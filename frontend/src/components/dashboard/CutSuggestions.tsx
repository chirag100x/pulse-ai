export default function CutSuggestions({ suggestions }: { suggestions: any[] }) {
    if (!suggestions || suggestions.length === 0) return null;
    return (
        <div className="card border-[#FF5C5C] bg-[rgba(255,92,92,0.05)] mb-6">
            <div className="flex items-center gap-2 mb-3">
                <span className="text-xl">⚠️</span>
                <span className="font-bold text-[#FF5C5C] text-sm">Over Target Suggestions</span>
            </div>
            <div className="space-y-2">
                {suggestions.map((s, i) => (
                    <div key={i} className="flex justify-between items-center text-sm p-2 rounded-lg bg-[rgba(255,255,255,0.03)] border border-[rgba(255,255,255,0.05)]">
                        <div>
                            <span className="font-bold text-[#F0F2FF]">{s.food}</span>
                            <span className="text-[#7B7F94] ml-2">→ {s.action} {s.swap_with && `with ${s.swap_with}`}</span>
                        </div>
                        <div className="text-[#B8FF57] text-xs font-semibold">{s.saving}</div>
                    </div>
                ))}
            </div>
        </div>
    );
}
