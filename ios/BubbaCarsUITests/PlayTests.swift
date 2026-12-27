import XCTest

/// Plays for a moment and saves pictures, which tools/check_shots.py then looks at.
final class PlayTests: XCTestCase {
    private let folder = URL(fileURLWithPath: "/tmp/bubba-shots", isDirectory: true)

    private func snap(_ name: String) throws {
        let png = XCUIScreen.main.screenshot().pngRepresentation
        try FileManager.default.createDirectory(at: folder, withIntermediateDirectories: true)
        try png.write(to: folder.appendingPathComponent(name + ".png"))
    }

    func testPlay() throws {
        XCUIDevice.shared.orientation = .landscapeLeft
        let app = XCUIApplication()
        app.launch()
        sleep(35)
        try snap("1-title")
        app.coordinate(withNormalizedOffset: CGVector(dx: 0.5, dy: 0.5)).tap()
        sleep(8)
        try snap("2-start")
        let a = app.coordinate(withNormalizedOffset: CGVector(dx: 0.78, dy: 0.35))
        let b = app.coordinate(withNormalizedOffset: CGVector(dx: 0.80, dy: 0.35))
        a.press(forDuration: 9, thenDragTo: b)
        sleep(3)
        try snap("3-hold")
        XCUIDevice.shared.press(.home)
        sleep(3)
        app.activate()
        sleep(8)
        try snap("5-resumed")
        XCTAssertEqual(app.state, .runningForeground)
    }
}
