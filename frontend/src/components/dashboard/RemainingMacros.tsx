export default function RemainingMacros({ gaps }: { gaps: any }) {
    if (!gaps) return null;
    return (
        <div className="grid grid-cols-3 gap-2 mb-4">
            <div className="card text-center p-3 border-[#b8ff5734] bg-[rgba(184,255,87,0.02)]">
                <div className="text-[#B8FF57] font-syne font-bold text-lg">{gaps.protein_g}g</div>
                <div className="text-[#7B7F94] text-xs">Protein req.</div>
            </div>
            <div className="card text-center p-3 border-[#60c4ff34] bg-[rgba(96,196,255,0.02)]">
                <div className="text-[#60C4FF] font-syne font-bold text-lg">{gaps.carbs_g}g</div>
                <div className="text-[#7B7F94] text-xs">Carbs req.</div>
            </div>
            <div className="card text-center p-3 border-[#ff9b3d34] bg-[rgba(255,155,61,0.02)]">
                <div className="text-[#FF9B3D] font-syne font-bold text-lg">{gaps.calories}</div>
                <div className="text-[#7B7F94] text-xs">Kcal req.</div>
            </div>
        </div>
    );
}
