import SwiftUI

struct Workout: Identifiable, Codable {
    let id: UUID
    let date: Date
    let exercise: String
    let reps: Int
    let seconds: Int
    let score: Int
}

final class Studio: ObservableObject {
    let camera = CameraFeed()
    @Published var exercise = "Squat"
    @Published var cameraOn = false
    @Published var starting = false
    @Published var started: Date?
    @Published var reps = 0
    @Published var score = 0
    @Published var degrees: Double?
    @Published var seconds = 0
    @Published var feedback = "Choose an exercise and start a session."
    @Published var history: [Workout] = []
    private var bent = false
    private var scoreTotal = 0
    private var generation = 0
    init() {
        if let data = UserDefaults.standard.data(forKey: "workouts"),
           let saved = try? JSONDecoder().decode([Workout].self, from: data) { history = saved }
        camera.onAngles = { [weak self] knee, elbow in self?.measure(knee,elbow) }
    }

    func open(startWorkout: Bool) {
        guard !starting else { return }
        starting = true
        let request = generation
        camera.start { [weak self] ok in
            guard let self else { return }
            guard request == self.generation else { self.camera.stop(); return }
            self.starting = false
            self.cameraOn = ok
            guard ok else { self.feedback = "Allow camera access in Settings, then try again."; return }
            if startWorkout {
                self.reset()
                self.feedback = "Move into view."
                self.started = Date()
            }
        }
    }

    private func measure(_ knee: Double?, _ elbow: Double?) {
        guard started != nil else { return }
        let curl = exercise == "Bicep Curl"
        degrees = curl ? elbow : knee
        guard let value = degrees else {
            score = 0
            feedback = curl ? "Keep your shoulder, elbow and wrist in view." : "Keep your hip, knee and ankle in view."
            return
        }
        if curl {
            score = value < 30 ? 55 : value < 45 ? 90 : 100
            feedback = value < 30 ? "Avoid curling your arm too far." : value <= 60 ? "Good curl. Keep your elbow controlled." : value >= 150 ? "Good extension. Curl your arm slowly." : "Keep your movement controlled."
        } else {
            score = value < 70 ? 55 : value < 80 ? 90 : value < 100 ? 95 : 100
            feedback = value < 70 ? "Avoid going too low." : value <= 100 ? "Good depth. Keep your movement controlled." : value >= 160 ? "Return to the starting position." : "Keep your back stable and movement controlled."
        }
        if value <= (curl ? 60 : 120) { bent = true }
        if bent && value >= (curl ? 150 : 160) {
            reps += 1
            scoreTotal += score
            bent = false
        }
    }

    func finish() {
        guard let start = started else { return }
        seconds = max(0,Int(Date().timeIntervalSince(start)))
        started = nil
        let item = Workout(id: UUID(), date: start, exercise: exercise, reps: reps, seconds: seconds,
                           score: reps > 0 ? Int((Double(scoreTotal)/Double(reps)).rounded()) : 0)
        history.insert(item,at:0)
        if let data = try? JSONEncoder().encode(history) { UserDefaults.standard.set(data,forKey:"workouts") }
        feedback = "Workout saved on this iPhone."
    }

    func close() {
        generation += 1
        starting = false
        finish()
        camera.stop()
        cameraOn = false
    }
    func reset() {
        guard started == nil else { return }
        bent = false; scoreTotal = 0; reps = 0; score = 0; degrees = nil; seconds = 0
        feedback = "Choose an exercise and start a session."
    }
}

@main
struct PhysioCoachApp: App {
    @StateObject private var studio = Studio()
    @Environment(\.scenePhase) private var phase
    var body: some Scene {
        WindowGroup {
            TabView {
                NavigationStack {
                    ScrollView {
                        VStack(alignment:.leading,spacing:18) {
                            Picker("Exercise", selection:$studio.exercise) {
                                Text("Squat").tag("Squat")
                                Text("Bicep Curl").tag("Bicep Curl")
                            }.pickerStyle(.segmented).disabled(studio.started != nil || studio.starting)
                            if studio.cameraOn {
                                Preview(feed:studio.camera).frame(height:280).clipShape(RoundedRectangle(cornerRadius:16))
                            } else {
                                Label("Camera preview",systemImage:"video").frame(maxWidth:.infinity,minHeight:160)
                                    .foregroundStyle(.white).background(.black,in:RoundedRectangle(cornerRadius:16))
                            }
                            HStack {
                                Button(studio.started == nil ? "Start Session" : "Stop Session") {
                                    if studio.started == nil { studio.open(startWorkout:true) } else { studio.finish() }
                                }.buttonStyle(.borderedProminent)
                                Button(studio.cameraOn ? "Stop Camera" : "Start Camera") {
                                    if studio.cameraOn { studio.close() } else { studio.open(startWorkout:false) }
                                }.buttonStyle(.bordered)
                            }.disabled(studio.starting)
                            GroupBox("Coach feedback") { Text(studio.feedback).frame(maxWidth:.infinity,alignment:.leading).padding(.top,4) }
                            VStack(spacing:10) {
                                LabeledContent("Repetitions",value:String(studio.reps))
                                LabeledContent("Movement score",value:"\(studio.score)/100")
                                LabeledContent(studio.exercise == "Squat" ? "Knee angle" : "Elbow angle",
                                               value:studio.degrees.map { String(format:"%.1f°",$0) } ?? "—")
                                TimelineView(.periodic(from:.now,by:1)) { context in
                                    let sec = studio.started.map { max(0,Int(context.date.timeIntervalSince($0))) } ?? studio.seconds
                                    LabeledContent("Session time",value:String(format:"%02d:%02d",sec/60,sec%60))
                                }
                            }.monospacedDigit()
                            Button("Reset dashboard") { studio.reset() }.disabled(studio.started != nil || studio.starting)
                            Text("Prototype movement feedback. Consult a qualified physiotherapist for clinical guidance.")
                                .font(.footnote).foregroundStyle(.secondary)
                        }.padding()
                    }.navigationTitle("Workout studio")
                }.tabItem { Label("Studio",systemImage:"figure.strengthtraining.traditional") }
                NavigationStack {
                    List {
                        if studio.history.isEmpty { Text("Your saved workouts will appear here.") }
                        ForEach(studio.history) { item in
                            VStack(alignment:.leading,spacing:5) {
                                Text(item.exercise).font(.headline)
                                Text(item.date.formatted()).font(.caption)
                                Text("\(item.reps) reps · \(item.score)/100 · \(item.seconds)s")
                            }
                        }
                    }.navigationTitle("Session history")
                }.tabItem { Label("History",systemImage:"clock") }
            }.tint(Color(red:0.24,green:0.40,blue:0.17))
            .onChange(of:phase) { state in if state == .background { studio.close() } }
        }
    }
}

