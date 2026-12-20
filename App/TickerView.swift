import SwiftUI

/// Bandeau d'actions qui défile de la gauche vers la droite, dans une capsule en verre.
struct TickerView: View {
    let stocks: [Stock]
    @State private var contentWidth: CGFloat = 0
    private let speed: Double = 36 // points par seconde

    var body: some View {
        TimelineView(.animation) { context in
            let shift: CGFloat = contentWidth > 0
                ? CGFloat((context.date.timeIntervalSinceReferenceDate * speed)
                    .truncatingRemainder(dividingBy: Double(contentWidth)))
                : 0
            HStack(spacing: 0) {
                items.onGeometryChange(for: CGFloat.self) { $0.size.width } action: { contentWidth = $0 }
                items
            }
            .fixedSize()
            .offset(x: shift - contentWidth)
            .frame(maxWidth: .infinity, alignment: .leading)
        }
        .frame(height: 44)
        .clipShape(Capsule())
        .glassEffect(.regular, in: .capsule)
        .accessibilityHidden(true)
    }

    private var items: some View {
        HStack(spacing: 28) {
            ForEach(Array((stocks + stocks).enumerated()), id: \.offset) { _, stock in
                HStack(spacing: 6) {
                    Text(stock.name).fontWeight(.semibold)
                    Text(stock.last.priceText).monospacedDigit()
                    Text("\(stock.isUp ? "▲" : "▼") \(stock.changePercent.percentText)")
                        .monospacedDigit()
                        .foregroundStyle(stock.trendColor)
                }
                .font(.subheadline)
            }
        }
        .padding(.horizontal, 14)
    }
}
