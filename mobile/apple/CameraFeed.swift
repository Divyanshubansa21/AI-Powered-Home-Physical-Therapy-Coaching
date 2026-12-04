import AVFoundation
import Vision
import SwiftUI

final class CameraFeed: NSObject, AVCaptureVideoDataOutputSampleBufferDelegate {
    let session = AVCaptureSession()
    private let queue = DispatchQueue(label: "coach.camera")
    private var lastFrame = 0.0
    private let pose = VNDetectHumanBodyPoseRequest()
    var onAngles: ((Double?, Double?) -> Void)?

    func start(_ done: @escaping (Bool) -> Void) {
        AVCaptureDevice.requestAccess(for: .video) { allowed in
            self.queue.async {
                guard allowed else { DispatchQueue.main.async { done(false) }; return }
                if self.session.inputs.isEmpty {
                    guard self.configure() else { DispatchQueue.main.async { done(false) }; return }
                }
                if !self.session.isRunning { self.session.startRunning() }
                let running = self.session.isRunning
                DispatchQueue.main.async { done(running) }
            }
        }
    }

    private func configure() -> Bool {
        session.beginConfiguration()
        defer { session.commitConfiguration() }
        session.sessionPreset = .vga640x480
        let device = AVCaptureDevice.default(.builtInWideAngleCamera, for: .video, position: .front)
            ?? AVCaptureDevice.default(for: .video)
        guard let camera = device, let input = try? AVCaptureDeviceInput(device: camera),
              session.canAddInput(input) else { return false }
        let output = AVCaptureVideoDataOutput()
        output.alwaysDiscardsLateVideoFrames = true
        output.setSampleBufferDelegate(self, queue: queue)
        session.addInput(input)
        guard session.canAddOutput(output) else { session.removeInput(input); return false }
        session.addOutput(output)
        if let connection = output.connection(with: .video), connection.isVideoOrientationSupported {
            connection.videoOrientation = .portrait
        }
        return true
    }

    func stop() {
        queue.async { if self.session.isRunning { self.session.stopRunning() } }
    }

    func captureOutput(_ output: AVCaptureOutput, didOutput sample: CMSampleBuffer, from connection: AVCaptureConnection) {
        let stamp = CMTimeGetSeconds(CMSampleBufferGetPresentationTimeStamp(sample))
        guard stamp - lastFrame > 0.10, let pixels = CMSampleBufferGetImageBuffer(sample) else { return }
        lastFrame = stamp
        var knee: Double?
        var elbow: Double?
        let handler = VNImageRequestHandler(cvPixelBuffer: pixels, orientation: .up, options: [:])
        if (try? handler.perform([pose])) != nil, let body = pose.results?.first,
           let points = try? body.recognizedPoints(.all) {
            typealias Joint = VNHumanBodyPoseObservation.JointName
            func angle(_ sides: [[Joint]]) -> Double? {
                var best: Float = 0.3
                var value: Double?
                for side in sides {
                    let p = side.compactMap { points[$0] }
                    guard p.count == 3, let confidence = p.map({ $0.confidence }).min(), confidence > best else { continue }
                    best = confidence
                    let w = Double(CVPixelBufferGetWidth(pixels)), h = Double(CVPixelBufferGetHeight(pixels))
                    func direction(_ i: Int) -> Double {
                        atan2(Double(p[i].location.y-p[1].location.y)*h, Double(p[i].location.x-p[1].location.x)*w)
                    }
                    let degrees = abs(direction(0)-direction(2))*180/Double.pi
                    value = min(degrees,360-degrees)
                }
                return value
            }
            knee = angle([[.leftHip,.leftKnee,.leftAnkle],[.rightHip,.rightKnee,.rightAnkle]])
            elbow = angle([[.leftShoulder,.leftElbow,.leftWrist],[.rightShoulder,.rightElbow,.rightWrist]])
        }
        let measured = (knee, elbow)
        DispatchQueue.main.async { self.onAngles?(measured.0, measured.1) }
    }
}

final class CameraView: UIView {
    override class var layerClass: AnyClass { AVCaptureVideoPreviewLayer.self }
}

struct Preview: UIViewRepresentable {
    let feed: CameraFeed
    func makeUIView(context: Context) -> CameraView {
        let view = CameraView()
        let layer = view.layer as! AVCaptureVideoPreviewLayer
        layer.session = feed.session
        layer.videoGravity = .resizeAspect
        layer.connection?.videoOrientation = .portrait
        view.backgroundColor = .black
        return view
    }
    func updateUIView(_ view: CameraView, context: Context) {}
}

