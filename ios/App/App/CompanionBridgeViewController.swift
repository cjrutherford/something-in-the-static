import Capacitor

class CompanionBridgeViewController: CAPBridgeViewController {
    override func capacitorDidLoad() {
        bridge?.registerPluginInstance(CompanionWidgetPlugin())
    }
}
