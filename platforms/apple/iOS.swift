import UIKit
import WebKit

@main
final class App: UIResponder, UIApplicationDelegate {
    var window: UIWindow?
    func application(_ application: UIApplication,
        didFinishLaunchingWithOptions options: [UIApplication.LaunchOptionsKey:Any]?) -> Bool {
        let window = UIWindow(frame: UIScreen.main.bounds)
        let controller = UIViewController()
        controller.view.backgroundColor = .black
        let view = WKWebView(frame:.zero)
        view.translatesAutoresizingMaskIntoConstraints = false
        controller.view.addSubview(view)
        let safe = controller.view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            view.leadingAnchor.constraint(equalTo:safe.leadingAnchor),
            view.trailingAnchor.constraint(equalTo:safe.trailingAnchor),
            view.topAnchor.constraint(equalTo:safe.topAnchor),
            view.bottomAnchor.constraint(equalTo:safe.bottomAnchor)])
        window.rootViewController = controller
        self.window = window
        window.makeKeyAndVisible()
        let url = Bundle.main.url(forResource:"index",withExtension:"html")!
        view.loadFileURL(url,allowingReadAccessTo:url)
        return true
    }
}
