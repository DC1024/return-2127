import Cocoa
import WebKit

final class App: NSObject, NSApplicationDelegate {
    var window: NSWindow!
    func applicationDidFinishLaunching(_ notification: Notification) {
        window = NSWindow(contentRect: NSMakeRect(0, 0, 1040, 800),
            styleMask: [.titled,.closable,.miniaturizable,.resizable], backing: .buffered, defer: false)
        window.title = "2127：返航"
        let view = WKWebView(frame: window.contentView!.bounds)
        window.contentView = view
        let url = Bundle.main.url(forResource:"index", withExtension:"html")!
        view.loadFileURL(url, allowingReadAccessTo: url)
        window.center()
        window.makeKeyAndOrderFront(nil)
        NSApp.activate(ignoringOtherApps:true)
    }
    func applicationShouldTerminateAfterLastWindowClosed(_ sender:NSApplication) -> Bool { true }
}
let app = NSApplication.shared
let delegate = App()
app.setActivationPolicy(.regular)
app.delegate = delegate
let bar = NSMenu()
let item = NSMenuItem()
bar.addItem(item)
let menu = NSMenu()
menu.addItem(withTitle:"退出 2127", action:#selector(NSApplication.terminate(_:)), keyEquivalent:"q")
item.submenu = menu
app.mainMenu = bar
app.run()
