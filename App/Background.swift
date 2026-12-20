import SwiftUI
import UIKit

struct BackgroundView: View {
    static let colors: [Color] = [
        .black,
        Color(red: 0.04, green: 0.09, blue: 0.19),
        Color(red: 0.05, green: 0.16, blue: 0.12),
        Color(red: 0.16, green: 0.07, blue: 0.20),
        Color(white: 0.11)
    ]

    let image: UIImage?
    let colorIndex: Int

    var body: some View {
        if let image {
            Image(uiImage: image)
                .resizable()
                .scaledToFill()
                .overlay(Color.black.opacity(0.25))
                .ignoresSafeArea()
        } else {
            Self.colors[min(max(colorIndex, 0), Self.colors.count - 1)]
                .ignoresSafeArea()
        }
    }
}

/// La photo de fond choisie est gardée dans un fichier de l'app.
enum BackgroundFile {
    static var url: URL {
        URL.applicationSupportDirectory.appending(path: "background.jpg")
    }

    static func load() -> UIImage? {
        UIImage(contentsOfFile: url.path)
    }

    static func save(_ image: UIImage) {
        try? FileManager.default.createDirectory(at: .applicationSupportDirectory, withIntermediateDirectories: true)
        try? image.jpegData(compressionQuality: 0.8)?.write(to: url)
    }

    static func remove() {
        try? FileManager.default.removeItem(at: url)
    }
}
