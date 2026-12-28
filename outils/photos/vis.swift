import Foundation
import Vision
import CoreImage
// vis fichiers… -> nom W H | xOeil yOeil xMenton yMenton (px, haut-gauche)
for f in CommandLine.arguments.dropFirst() {
  guard let im = CIImage(contentsOf: URL(fileURLWithPath:f)) else { continue }
  let bg = im.composited(over: CIImage(color: CIColor(red:0.6,green:0.6,blue:0.6)).cropped(to: im.extent))
  let r = VNDetectFaceLandmarksRequest(); try? VNImageRequestHandler(ciImage:bg).perform([r])
  let W = im.extent.width, H = im.extent.height
  let n = (f as NSString).lastPathComponent.replacingOccurrences(of:".png", with:"")
  guard let o = r.results?.max(by:{ $0.boundingBox.width < $1.boundingBox.width }), let l = o.landmarks, let g = l.leftEye, let d = l.rightEye, let c = l.faceContour else { print(n,Int(W),Int(H),"AUCUN"); continue }
  let s = CGSize(width:W,height:H)
  func moy(_ x: VNFaceLandmarkRegion2D)->CGPoint { let p = x.pointsInImage(imageSize:s); return CGPoint(x:p.map{$0.x}.reduce(0,+)/CGFloat(p.count), y:p.map{$0.y}.reduce(0,+)/CGFloat(p.count)) }
  let a = moy(g), b = moy(d), m = c.pointsInImage(imageSize:s).min(by:{$0.y<$1.y})!
  print(n,Int(W),Int(H),Int((a.x+b.x)/2),Int(H-(a.y+b.y)/2),Int(m.x),Int(H-m.y),Int(hypot(a.x-b.x,a.y-b.y)))
}
