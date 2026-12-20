import SwiftUI
import PhotosUI

/// Le bouton « + » : activer ou retirer des actions de la liste.
struct WatchlistSheet: View {
    @Binding var watchlistRaw: String
    @Environment(\.dismiss) private var dismiss

    private var current: [String] {
        watchlistRaw.split(separator: ",").map(String.init)
    }

    private func binding(for symbol: String) -> Binding<Bool> {
        Binding(
            get: { current.contains(symbol) },
            set: { isOn in
                var list = current
                if isOn {
                    if !list.contains(symbol) { list.append(symbol) }
                } else {
                    list.removeAll { $0 == symbol }
                }
                watchlistRaw = list.joined(separator: ",")
            }
        )
    }

    var body: some View {
        NavigationStack {
            List(Market.all) { stock in
                Toggle(isOn: binding(for: stock.symbol)) {
                    VStack(alignment: .leading) {
                        Text(stock.name)
                        Text(stock.symbol).font(.caption).foregroundStyle(.secondary)
                    }
                }
            }
            .navigationTitle("Mes actions")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("OK") { dismiss() }
                }
            }
        }
        .presentationDetents([.medium, .large])
    }
}

/// Le fond de l'app : une couleur ou une photo.
struct BackgroundSheet: View {
    @Binding var pickerItem: PhotosPickerItem?
    let onColor: (Int) -> Void
    @Environment(\.dismiss) private var dismiss

    var body: some View {
        NavigationStack {
            VStack(alignment: .leading, spacing: 20) {
                HStack(spacing: 14) {
                    ForEach(BackgroundView.colors.indices, id: \.self) { index in
                        Button {
                            onColor(index)
                        } label: {
                            Circle()
                                .fill(BackgroundView.colors[index])
                                .frame(width: 44, height: 44)
                                .overlay(Circle().stroke(.white.opacity(0.25), lineWidth: 1))
                        }
                        .accessibilityLabel("Couleur \(index + 1)")
                    }
                }

                PhotosPicker(selection: $pickerItem, matching: .images) {
                    Label("Choisir une photo", systemImage: "photo")
                }
                .buttonStyle(.glass)

                Spacer()
            }
            .padding()
            .navigationTitle("Fond")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .confirmationAction) {
                    Button("OK") { dismiss() }
                }
            }
        }
        .presentationDetents([.height(260)])
    }
}
