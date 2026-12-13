import SwiftUI
import UIKit
import WidgetKit

private let appGroup = "group.com.aetheria.vpet"

struct CompanionEntry: TimelineEntry {
    let date: Date
    let name: String
    let status: String
    let imageData: Data?
}

struct CompanionProvider: TimelineProvider {
    func placeholder(in context: Context) -> CompanionEntry {
        CompanionEntry(date: .now, name: "Companion", status: "Ready for an adventure", imageData: nil)
    }

    func getSnapshot(in context: Context, completion: @escaping (CompanionEntry) -> Void) {
        completion(readEntry())
    }

    func getTimeline(in context: Context, completion: @escaping (Timeline<CompanionEntry>) -> Void) {
        completion(Timeline(entries: [readEntry()], policy: .never))
    }

    private func readEntry() -> CompanionEntry {
        let defaults = UserDefaults(suiteName: appGroup)
        return CompanionEntry(date: .now,
                              name: defaults?.string(forKey: "companion.name") ?? "Companion",
                              status: defaults?.string(forKey: "companion.status") ?? "Open the app to meet your pet",
                              imageData: defaults?.data(forKey: "companion.image"))
    }
}

struct CompanionWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: CompanionEntry

    var body: some View {
        let layout = family == .systemSmall ? AnyLayout(VStackLayout(spacing: 4)) : AnyLayout(HStackLayout(spacing: 12))
        layout {
            companionImage
                .frame(width: 58, height: 58)
                .clipShape(RoundedRectangle(cornerRadius: 12))
            VStack(alignment: .leading, spacing: 5) {
                Text(entry.name).font(.headline).lineLimit(1)
                Text(entry.status).font(.caption).foregroundStyle(.secondary).lineLimit(2)
            }
            if family != .systemSmall { Spacer(minLength: 0) }
        }
        .foregroundStyle(.white)
        .containerBackground(Color(red: 0.04, green: 0.06, blue: 0.10), for: .widget)
        .widgetURL(URL(string: "agy-digipet://companion"))
    }

    @ViewBuilder private var companionImage: some View {
        if let data = entry.imageData, let image = UIImage(data: data) {
            Image(uiImage: image).interpolation(.none).resizable().scaledToFill()
        } else {
            ZStack {
                Color.cyan.opacity(0.16)
                Image(systemName: "pawprint.fill").font(.title2).foregroundStyle(.cyan)
            }
        }
    }
}

@main
struct CompanionWidget: Widget {
    let kind = "CompanionWidget"
    var body: some WidgetConfiguration {
        StaticConfiguration(kind: kind, provider: CompanionProvider()) { entry in
            CompanionWidgetView(entry: entry)
        }
        .configurationDisplayName("Something in the Static")
        .description("See your companion's latest status.")
        .supportedFamilies([.systemSmall, .systemMedium])
    }
}
