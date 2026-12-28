import Foundation
import Vision
import CoreImage
import AppKit
// dec <config.json> : [{id,src,x,y,w,h,fx,fy,s}] -> PNG détouré (s = agrandissement)
struct C: Codable { var id:String; var src:String; var x:Int; var y:Int; var w:Int; var h:Int; var fx:Int; var fy:Int; var s:Double; var mode:String? }
let a = CommandLine.arguments; let cs = try! JSONDecoder().decode([C].self, from: Data(contentsOf: URL(fileURLWithPath:a[1]))); let out = a[2]
let ctx = CIContext()
for c in cs { autoreleasepool {
  guard let im0 = CIImage(contentsOf: URL(fileURLWithPath:c.src), options:[.applyOrientationProperty:true]) else { print("??",c.id); return }
  let H = im0.extent.height
  var im = im0.clampedToExtent().cropped(to: CGRect(x:Double(c.x), y:H-Double(c.y+c.h), width:Double(c.w), height:Double(c.h))).transformed(by: CGAffineTransform(translationX:-Double(c.x), y:-(H-Double(c.y+c.h))))
  if c.s != 1 { im = im.applyingFilter("CILanczosScaleTransform", parameters:[kCIInputScaleKey:c.s]) }
  let W = Int(Double(c.w)*c.s), Hh = Int(Double(c.h)*c.s)
  guard let cg = ctx.createCGImage(im, from: CGRect(x:0,y:0,width:W,height:Hh)) else { print("cg",c.id); return }
  let h = VNImageRequestHandler(cgImage: cg)
  do {
    var obs: VNInstanceMaskObservation?
    if c.mode == "fg" { let r = VNGenerateForegroundInstanceMaskRequest(); try h.perform([r]); obs = r.results?.first }
    else { let r = VNGeneratePersonInstanceMaskRequest(); try h.perform([r]); obs = r.results?.first }
    guard let o = obs else { print("rien",c.id); return }
    let px = Int(Double(c.fx-c.x)*c.s), py = Int(Double(c.fy-c.y)*c.s)
    var best = 0, bv = -1.0
    for i in o.allInstances {
      let m = try o.generateScaledMaskForImage(forInstances: IndexSet(integer:i), from: h)
      CVPixelBufferLockBaseAddress(m,.readOnly); let b = CVPixelBufferGetBaseAddress(m)!.assumingMemoryBound(to: Float.self), st = CVPixelBufferGetBytesPerRow(m)/4
      var v = 0.0; for dy in stride(from:-20,through:20,by:5){ for dx in stride(from:-20,through:20,by:5){ let X=min(max(px+dx,0),CVPixelBufferGetWidth(m)-1),Y=min(max(py+dy,0),CVPixelBufferGetHeight(m)-1); v += Double(b[Y*st+X]) } }
      CVPixelBufferUnlockBaseAddress(m,.readOnly); if v>bv { bv=v; best=i }
    }
    let m = try o.generateScaledMaskForImage(forInstances: IndexSet(integer:best), from: h)
    let mi = CIImage(cvPixelBuffer:m), res = CIImage(cgImage:cg).applyingFilter("CIBlendWithMask", parameters:[kCIInputMaskImageKey:mi, kCIInputBackgroundImageKey:CIImage.empty()])
    try ctx.writePNGRepresentation(of: res, to: URL(fileURLWithPath: out+"/"+c.id+".png"), format:.RGBA8, colorSpace: CGColorSpace(name:CGColorSpace.sRGB)!)
    print(c.id, W, Hh, "instances", o.allInstances.count, "score", Int(bv))
  } catch { print("err",c.id,error) }
} }
