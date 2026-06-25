const languageColors: Record<string, string> = {
    JavaScript: "bg-yellow-400 text-black",
    TypeScript: "bg-blue-500 text-white",
    Python:     "bg-blue-700 text-white",
    PHP:        "bg-indigo-400 text-white",
    Java:       "bg-red-500 text-white",
    "C#":       "bg-green-600 text-white",
    "C++":      "bg-pink-500 text-white",
    Ruby:       "bg-red-600 text-white",
    Go:         "bg-cyan-400 text-black",
    Rust:       "bg-orange-600 text-white",
    HTML:       "bg-orange-500 text-white",
    CSS:        "bg-blue-500 text-white",
    Blade:      "bg-red-500 text-white",
    Shell:      "bg-lime-400 text-black",
    Dart:       "bg-sky-400 text-black",
    Swift:      "bg-orange-400 text-white",
    Kotlin:     "bg-violet-500 text-white",
};

export function getLangColor (lang: string) {
    return languageColors[lang] ?? "bg-gray-500 text-white";
}