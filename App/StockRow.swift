import SwiftUI
import CandleKitCore
import CandleKitWidgets

/// Une ligne : à gauche le nom, le prix et l'actu, à droite la courbe.
struct StockRow: View {
    let stock: Stock

    var body: some View {
        HStack(spacing: 12) {
            VStack(alignment: .leading, spacing: 2) {
                Text(stock.name).font(.headline)
                Text(stock.symbol).font(.caption.weight(.semibold)).foregroundStyle(.tertiary)
                Text(stock.last.priceText)
                    .font(.title3.bold())
                    .monospacedDigit()
                    .padding(.top, 8)
                Text(stock.changePercent.percentText)
                    .font(.footnote.weight(.semibold))
                    .monospacedDigit()
                    .foregroundStyle(stock.trendColor)
                Text(stock.news)
                    .font(.caption)
                    .foregroundStyle(.secondary)
                    .lineLimit(3)
                    .padding(.top, 8)
            }
            .padding(16)
            .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 28))

            WidgetCandleChart(Array(stock.candles.suffix(60)), mode: .line, upColor: .green, downColor: .red)
                .padding(16)
                .frame(maxWidth: .infinity, maxHeight: .infinity)
                .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 28))
        }
        .frame(height: 170)
        .accessibilityElement(children: .combine)
        .accessibilityHint("Ouvre le graphique en grand")
    }
}
