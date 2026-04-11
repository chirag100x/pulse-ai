export default function WorkoutCard({ ex, index }: { ex: any, index: number }) {
    return (
        <div className="card mb-2 flex items-center p-4">
            <div className="w-8 h-8 rounded-full border border-[#B8FF57] flex items-center justify-center text-[#B8FF57] text-sm font-bold mr-4 shrink-0">
                {index + 1}
            </div>
            <div className="flex-1">
                <div className="text-[#F0F2FF] font-semibold mb-1">{ex.name}</div>
                <div className="text-xs text-[#7B7F94]">{ex.sets} sets · {ex.reps} reps · {ex.rest} rest</div>
            </div>
            <div className="ml-4 max-w-[100px] text-[10px] text-[#B8FF57] bg-[rgba(184,255,87,0.08)] p-2 rounded text-right italic">
                {ex.tip}
            </div>
        </div>
    );
}
