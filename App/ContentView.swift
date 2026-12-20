import SwiftUI
import PhotosUI

struct SelectedStock: Identifiable {
    let id: String
}

struct ContentView: View {
    @AppStorage("watchlist") private var watchlistRaw = "NVDA,GOOGL,XAU"
    @AppStorage("bgColor") private var bgColor = 0
    @State private var bgImage = BackgroundFile.load()
    @State private var pickerItem: PhotosPickerItem?
    @State private var selected: SelectedStock?
    @State private var showList = false
    @State private var showBackground = false
    @Namespace private var zoom

    private var watchlist: [Stock] {
        watchlistRaw.split(separator: ",").map { Market.stock(String($0)) }
    }

    var body: some View {
        ZStack {
            BackgroundView(image: bgImage, colorIndex: bgColor)

            ScrollView {
                VStack(alignment: .leading, spacing: 14) {
                    VStack(alignment: .leading, spacing: 4) {
                        Text("Mes actions suivies")
                            .font(.largeTitle.bold())
                        Text("Maquette avec des données d'exemple, fictives.")
                            .font(.footnote)
                            .foregroundStyle(.secondary)
                    }
                    .padding(22)
                    .frame(maxWidth: .infinity, alignment: .leading)
                    .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 28))

                    if watchlist.isEmpty {
                        Text("Aucune action. Appuie sur + pour en ajouter.")
                            .foregroundStyle(.secondary)
                            .frame(maxWidth: .infinity)
                            .padding(28)
                            .background(.ultraThinMaterial, in: RoundedRectangle(cornerRadius: 28))
                    }

                    ForEach(watchlist) { stock in
                        Button {
                            selected = SelectedStock(id: stock.symbol)
                        } label: {
                            StockRow(stock: stock)
                        }
                        .buttonStyle(.plain)
                        .matchedTransitionSource(id: stock.symbol, in: zoom)
                    }
                }
                .padding(.horizontal, 16)
                .padding(.bottom, 12)
            }
            .safeAreaInset(edge: .top) {
                TickerView(stocks: watchlist.isEmpty ? Array(Market.all.prefix(3)) : watchlist)
                    .padding(.horizontal, 16)
                    .padding(.bottom, 4)
            }
            .safeAreaBar(edge: .bottom) {
                HStack {
                    Button("Fond") { showBackground = true }
                        .buttonStyle(.glass)
                        .buttonBorderShape(.capsule)
                    Spacer()
                    Button {
                        showList = true
                    } label: {
                        Image(systemName: "plus")
                    }
                    .buttonStyle(.glass)
                    .buttonBorderShape(.circle)
                    .accessibilityLabel("Modifier la liste des actions")
                }
                .padding(.horizontal, 16)
                .padding(.vertical, 8)
            }
        }
        .fullScreenCover(item: $selected) { item in
            ChartScreen(stock: Market.stock(item.id))
                .navigationTransition(.zoom(sourceID: item.id, in: zoom))
        }
        .sheet(isPresented: $showList) {
            WatchlistSheet(watchlistRaw: $watchlistRaw)
        }
        .sheet(isPresented: $showBackground) {
            BackgroundSheet(pickerItem: $pickerItem) { index in
                bgColor = index
                BackgroundFile.remove()
                bgImage = nil
            }
        }
        .onChange(of: pickerItem) { _, item in
            guard let item else { return }
            Task {
                if let data = try? await item.loadTransferable(type: Data.self),
                   let image = UIImage(data: data) {
                    BackgroundFile.save(image)
                    bgImage = image
                }
            }
        }
    }
}
