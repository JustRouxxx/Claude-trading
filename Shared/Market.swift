import SwiftUI
import CandleKitCore

/// Une action avec des bougies d'exemple (fausses données, toujours les mêmes pour un symbole donné).
struct Stock: Identifiable {
    let symbol: String
    let name: String
    let news: String
    let candles: [Candle]

    var id: String { symbol }
    var last: Double { candles.last?.close ?? 0 }

    /// Variation sur les 40 derniers jours.
    var changePercent: Double {
        guard let first = candles.suffix(40).first, first.close != 0 else { return 0 }
        return (last / first.close - 1) * 100
    }
    var isUp: Bool { changePercent >= 0 }
    var trendColor: Color { isUp ? .green : .red }

    /// Symbole utilisé pour ouvrir l'app Bourse d'Apple.
    var bourseSymbol: String {
        switch symbol {
        case "XAU": return "GC=F"
        case "MC": return "MC.PA"
        default: return symbol
        }
    }

    init(_ symbol: String, _ name: String, price: Double, volatility: Double, news: String) {
        self.symbol = symbol
        self.name = name
        self.news = news
        let seed = symbol.unicodeScalars.reduce(UInt64(7)) { $0 &* 31 &+ UInt64($1.value) }
        self.candles = CandleSampleData.randomWalk(
            count: 120,
            interval: 86_400,
            startPrice: price,
            volatility: volatility,
            seed: seed
        )
    }
}

enum Market {
    static let all: [Stock] = [
        Stock("NVDA", "Nvidia", price: 178, volatility: 0.024, news: "Nouvelles commandes de puces pour l'IA annoncées."),
        Stock("GOOGL", "Google", price: 301, volatility: 0.018, news: "Alphabet présente une mise à jour de son assistant IA."),
        Stock("XAU", "Or", price: 4210, volatility: 0.009, news: "L'or monte quand le dollar recule."),
        Stock("AAPL", "Apple", price: 271, volatility: 0.014, news: "Les ventes d'iPhone dépassent les attentes."),
        Stock("TSLA", "Tesla", price: 432, volatility: 0.035, news: "Tesla élargit sa gamme en Europe."),
        Stock("MSFT", "Microsoft", price: 478, volatility: 0.013, news: "Microsoft renforce son offre cloud et IA."),
        Stock("AMZN", "Amazon", price: 229, volatility: 0.016, news: "Amazon vise un record pour les fêtes."),
        Stock("MC", "LVMH", price: 612, volatility: 0.015, news: "Le luxe résiste malgré la prudence des clients.")
    ]

    static func stock(_ symbol: String) -> Stock {
        all.first { $0.symbol == symbol } ?? all[0]
    }
}

extension Double {
    var priceText: String { formatted(.number.precision(.fractionLength(2))) }
    var percentText: String { (self >= 0 ? "+" : "") + formatted(.number.precision(.fractionLength(2))) + " %" }
}
