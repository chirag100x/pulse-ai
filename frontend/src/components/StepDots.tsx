export default function StepDots({ total = 4, active = 0 }: { total?: number, active?: number }) {
    return (
        <div className="flex items-center justify-center gap-[5px] mb-8">
            {Array.from({ length: total }).map((_, i) => (
                <div key={i} className={`h-2 rounded-full transition-all duration-300 ${i === active ? "w-6 bg-[#B8FF57]" : "w-2 bg-[rgba(255,255,255,0.1)]"}`} />
            ))}
        </div>
    );
}
