// Still pictures shown on the phone version of Movement before a video is pressed, so phones download nothing until then.
// Run by hand when the Movement videos change, from the site folder:
//   swift scripts/build-movement-stills.swift <video-url> <second> [<video-url> <second> ...]
// Saves public/movement/stills/<hash>.jpg and rewrites lib/movementStills.json (the list the page reads).
import AVFoundation
import CoreGraphics
import Foundation
import ImageIO
import UniformTypeIdentifiers

let out = URL(fileURLWithPath: "public/movement/stills", isDirectory: true)
try FileManager.default.createDirectory(at: out, withIntermediateDirectories: true)

var args = Array(CommandLine.arguments.dropFirst())
while args.count >= 2 {
    let url = URL(string: args.removeFirst())!
    let second = Double(args.removeFirst())!
    let hash = url.deletingPathExtension().lastPathComponent

    let gen = AVAssetImageGenerator(asset: AVURLAsset(url: url))
    gen.appliesPreferredTrackTransform = true
    gen.requestedTimeToleranceBefore = .zero
    gen.requestedTimeToleranceAfter = .zero
    gen.maximumSize = CGSize(width: 1280, height: 1280)
    let image = try gen.copyCGImage(at: CMTime(seconds: second, preferredTimescale: 600), actualTime: nil)

    let file = out.appendingPathComponent("\(hash).jpg")
    let dest = CGImageDestinationCreateWithURL(file as CFURL, UTType.jpeg.identifier as CFString, 1, nil)!
    CGImageDestinationAddImage(dest, image, [kCGImageDestinationLossyCompressionQuality: 0.82] as CFDictionary)
    CGImageDestinationFinalize(dest)
    print(hash.prefix(10), "\(image.width)x\(image.height)")
}

let hashes = try FileManager.default.contentsOfDirectory(atPath: out.path)
    .filter { $0.hasSuffix(".jpg") }.map { String($0.dropLast(4)) }.sorted()
try JSONSerialization.data(withJSONObject: hashes, options: .prettyPrinted)
    .write(to: URL(fileURLWithPath: "lib/movementStills.json"))
