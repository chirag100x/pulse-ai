export default function MacroProgressBar({ title, eaten, target, color }: { title: string, eaten: number, target: number, color: string }) {
    const pct = Math.min((eaten / (target || 1)) * 100, 100);
    const over = eaten > target * 1.05;
    const finalColor = over ? "bg-[#FF5C5C]" : color;
    
    return (
        <div className="mb-3">
            <div className="flex justify-between text-xs mb-1">
                <span className="text-[#F0F2FF]">{title}</span>
                <span className="text-[#7B7F94]">{Math.round(eaten)} / {target}g</span>
            </div>
            <div className="h-1.5 w-full bg-[#111318] rounded-full overflow-hidden">
                <div className={`h-full ${finalColor} transition-all duration-1000 ease-out rounded-full`} style={{ width: `${pct}%` }} />
            </div>
        </div>
    );
}
