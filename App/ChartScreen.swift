import SwiftUI
import CandleKit
import CandleKitCore

/// Le graphique en grand, en paysage. S'ouvre avec l'animation de zoom depuis la ligne touchée.
struct ChartScreen: View {
    let stock: Stock
    @Environment(\.dismiss) private var dismiss
    @State private var state = CandleChartState(candleSpacing: 10)

    var body: some View {
        ZStack(alignment: .topTrailing) {
            Color.black.ignoresSafeArea()

            VStack(alignment: .leading, spacing: 8) {
                VStack(alignment: .leading, spacing: 2) {
                    Text("\(stock.name) (\(stock.symbol))")
                        .font(.title2.bold())
                    HStack(spacing: 10) {
                        Text(stock.last.priceText)
                            .font(.title.bold())
                            .monospacedDigit()
                        Text(stock.changePercent.percentText)
                            .font(.headline)
                            .monospacedDigit()
                            .foregroundStyle(stock.trendColor)
                    }
                }
                .padding(.trailing, 64)

                CandlestickChart(stock.candles, state: state)
                    .indicators([.sma(20), .ema(50)])
            }
            .padding(.horizontal)

            Button {
                dismiss()
            } label: {
                Image(systemName: "xmark")
            }
            .buttonStyle(.glass)
            .buttonBorderShape(.circle)
            .padding(.trailing)
            .accessibilityLabel("Fermer")
        }
        .preferredColorScheme(.dark)
        .onAppear { Orientation.set(.landscape) }
        .onDisappear { Orientation.set(.portrait) }
    }
}
