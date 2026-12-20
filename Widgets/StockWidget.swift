import WidgetKit
import SwiftUI
import AppIntents
import CandleKitCore
import CandleKitWidgets

// MARK: - Choix de l'action (modifiable en maintenant le doigt sur le widget)

enum StockChoice: String, AppEnum {
    case NVDA, GOOGL, XAU, AAPL, TSLA, MSFT, AMZN, MC

    static var typeDisplayRepresentation: TypeDisplayRepresentation { "Action" }
    static var caseDisplayRepresentations: [StockChoice: DisplayRepresentation] {
        [
            .NVDA: "Nvidia", .GOOGL: "Google", .XAU: "Or", .AAPL: "Apple",
            .TSLA: "Tesla", .MSFT: "Microsoft", .AMZN: "Amazon", .MC: "LVMH"
        ]
    }
}

struct SelectStockIntent: WidgetConfigurationIntent {
    static var title: LocalizedStringResource { "Action" }
    static var description: IntentDescription { "Choisis l'action à suivre." }

    @Parameter(title: "Action", default: .NVDA)
    var stock: StockChoice
}

// MARK: - Données

struct StockEntry: TimelineEntry {
    let date: Date
    let stock: Stock
}

struct StockProvider: AppIntentTimelineProvider {
    func placeholder(in context: Context) -> StockEntry {
        StockEntry(date: .now, stock: Market.stock("NVDA"))
    }

    func snapshot(for configuration: SelectStockIntent, in context: Context) async -> StockEntry {
        StockEntry(date: .now, stock: Market.stock(configuration.stock.rawValue))
    }

    func timeline(for configuration: SelectStockIntent, in context: Context) async -> Timeline<StockEntry> {
        let entry = StockEntry(date: .now, stock: Market.stock(configuration.stock.rawValue))
        return Timeline(entries: [entry], policy: .after(.now.addingTimeInterval(30 * 60)))
    }
}

// MARK: - Affichage

struct StockWidgetView: View {
    @Environment(\.widgetFamily) private var family
    let entry: StockEntry

    var body: some View {
        let stock = entry.stock
        Group {
            switch family {
            case .accessoryInline:
                Text("\(stock.symbol) \(stock.changePercent.percentText)")

            case .accessoryCircular:
                ZStack {
                    AccessoryWidgetBackground()
                    VStack(spacing: 2) {
                        Text(stock.symbol).font(.caption2.bold())
                        SparklineView(candles: Array(stock.candles.suffix(30)), color: .primary)
                            .frame(height: 18)
                            .padding(.horizontal, 8)
                    }
                }

            case .accessoryRectangular:
                VStack(alignment: .leading, spacing: 2) {
                    HStack {
                        Text(stock.name).font(.headline).widgetAccentable()
                        Spacer()
                        Text(stock.changePercent.percentText).font(.caption.bold())
                    }
                    Text(stock.last.priceText).font(.caption)
                    SparklineView(candles: Array(stock.candles.suffix(30)), color: .primary)
                        .frame(maxHeight: .infinity)
                }

            case .systemMedium:
                HStack(spacing: 14) {
                    VStack(alignment: .leading, spacing: 2) {
                        Text(stock.name).font(.headline)
                        Text(stock.last.priceText).font(.title2.bold()).monospacedDigit()
                        Text(stock.changePercent.percentText)
                            .font(.subheadline.weight(.semibold))
                            .foregroundStyle(stock.trendColor)
                        Text(stock.news).font(.caption).foregroundStyle(.secondary).lineLimit(3)
                            .padding(.top, 6)
                    }
                    .frame(maxWidth: .infinity, alignment: .leading)
                    WidgetCandleChart(Array(stock.candles.suffix(60)), mode: .line)
                        .frame(maxWidth: .infinity)
                }

            default:
                VStack(alignment: .leading, spacing: 2) {
                    Text(stock.name).font(.headline)
                    Text(stock.last.priceText).font(.title3.bold()).monospacedDigit()
                    Text(stock.changePercent.percentText)
                        .font(.footnote.weight(.semibold))
                        .foregroundStyle(stock.trendColor)
                    WidgetCandleChart(Array(stock.candles.suffix(60)), mode: .line)
                        .padding(.top, 6)
                }
                .frame(maxWidth: .infinity, alignment: .leading)
            }
        }
        .containerBackground(.fill.tertiary, for: .widget)
        // Ouvre l'app Bourse d'Apple sur cette action (ce lien n'est pas documenté par Apple).
        .widgetURL(URL(string: "stocks://?symbol=\(stock.bourseSymbol)"))
    }
}

struct StockWidget: Widget {
    var body: some WidgetConfiguration {
        AppIntentConfiguration(kind: "StockWidget", intent: SelectStockIntent.self, provider: StockProvider()) { entry in
            StockWidgetView(entry: entry)
        }
        .configurationDisplayName("Action suivie")
        .description("Le cours et la courbe d'une action.")
        .supportedFamilies([.systemSmall, .systemMedium, .accessoryRectangular, .accessoryCircular, .accessoryInline])
    }
}

@main
struct MesActionsWidgets: WidgetBundle {
    var body: some Widget {
        StockWidget()
    }
}
