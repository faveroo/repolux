/** Tab focus follows the APG horizontal tabs pattern. No network action. */
export function nextAnalysisIndex(
    key: string,
    index: number,
    length: number,
): number | null {
    if (length < 1 || index < 0 || index >= length) {
        return null;
    }

    return key === 'ArrowRight'
        ? (index + 1) % length
        : key === 'ArrowLeft'
          ? (index + length - 1) % length
          : key === 'Home'
            ? 0
            : key === 'End'
              ? length - 1
              : null;
}
