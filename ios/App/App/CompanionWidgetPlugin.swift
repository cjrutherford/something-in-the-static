import Capacitor
import Foundation
import WidgetKit

@objc(CompanionWidgetPlugin)
public class CompanionWidgetPlugin: CAPPlugin, CAPBridgedPlugin {
    public let identifier = "CompanionWidgetPlugin"
    public let jsName = "CompanionWidget"
    public let pluginMethods: [CAPPluginMethod] = [
        CAPPluginMethod(name: "update", returnType: CAPPluginReturnPromise)
    ]

    private let suite = "group.com.aetheria.vpet"

    @objc func update(_ call: CAPPluginCall) {
        guard let defaults = UserDefaults(suiteName: suite) else {
            call.reject("App Group is unavailable. Enable the shared App Group in Xcode.")
            return
        }
        let name = String((call.getString("name") ?? "Companion").prefix(48))
        let status = String((call.getString("status") ?? "Ready").prefix(96))
        defaults.set(name, forKey: "companion.name")
        defaults.set(status, forKey: "companion.status")
        if let imageDataURL = call.getString("image"),
           let comma = imageDataURL.firstIndex(of: ","),
           imageDataURL[..<comma].contains("data:image/png;base64"),
           let data = Data(base64Encoded: String(imageDataURL[imageDataURL.index(after: comma)...])),
           data.count <= 1_500_000 {
            defaults.set(data, forKey: "companion.image")
        }
        WidgetCenter.shared.reloadAllTimelines()
        call.resolve(["ok": true])
    }
}
