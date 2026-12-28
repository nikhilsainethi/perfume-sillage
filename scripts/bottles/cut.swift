import Foundation; import Vision; import CoreImage; import ImageIO; import UniformTypeIdentifiers
// cut in.jpg out.png [x y w h in 0..1, top-left origin]
let a = CommandLine.arguments
let ctx = CIContext()
var img = CIImage(contentsOf: URL(fileURLWithPath: a[1]), options: [.applyOrientationProperty: true])!
if a.count > 6, let x = Double(a[3]), let y = Double(a[4]), let w = Double(a[5]), let h = Double(a[6]) {
  let e = img.extent
  img = img.cropped(to: CGRect(x: e.width*x, y: e.height*(1-y-h), width: e.width*w, height: e.height*h))
  img = img.transformed(by: .init(translationX: -img.extent.minX, y: -img.extent.minY))
}
let cg = ctx.createCGImage(img, from: img.extent)!
let h = VNImageRequestHandler(cgImage: cg); let r = VNGenerateForegroundInstanceMaskRequest()
try h.perform([r])
guard let o = r.results?.first else { print("NO SUBJECT", a[1]); exit(2) }
// keep the largest instance only
let m = o.instanceMask; CVPixelBufferLockBaseAddress(m, .readOnly)
let W = CVPixelBufferGetWidth(m), H = CVPixelBufferGetHeight(m), B = CVPixelBufferGetBytesPerRow(m)
let p = CVPixelBufferGetBaseAddress(m)!.assumingMemoryBound(to: UInt8.self); var n = [Int](repeating: 0, count: 256)
for y in 0..<H { for x in 0..<W { n[Int(p[y*B+x])] += 1 } }
CVPixelBufferUnlockBaseAddress(m, .readOnly)
let best = (1..<256).max { n[$0] < n[$1] }!
let buf = try o.generateMaskedImage(ofInstances: IndexSet(integer: best), from: h, croppedToInstancesExtent: true)
let out = CIImage(cvPixelBuffer: buf); let ocg = ctx.createCGImage(out, from: out.extent, format: .RGBA8, colorSpace: CGColorSpace(name: CGColorSpace.sRGB)!)!
let d = CGImageDestinationCreateWithURL(URL(fileURLWithPath: a[2]) as CFURL, UTType.png.identifier as CFString, 1, nil)!
CGImageDestinationAddImage(d, ocg, nil); CGImageDestinationFinalize(d)
print(a[2].split(separator: "/").last!, ocg.width, ocg.height, "instances", o.allInstances.count)
