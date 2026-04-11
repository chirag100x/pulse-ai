export default function Logo({ size = "md" }: { size?: "sm" | "md" | "lg" }) {
    const map = { sm: "w-7 h-7 text-lg", md: "w-9 h-9 text-2xl", lg: "w-11 h-11 text-3xl" };
    const classes = map[size];
    return (
        <div className="flex items-center gap-3">
            <div className={`bg-green-400 rounded-xl flex items-center justify-center text-black ${classes.split(' ')[0]} ${classes.split(' ')[1]}`}>
                <svg width="60%" height="60%" viewBox="0 0 24 24" fill="currentColor"><path d="M13 2L3 14h9l-1 8 10-12h-9l1-8z"/></svg>
            </div>
            <span className={`font-syne font-extrabold tracking-tight ${classes.split(' ')[2]}`}>PulseAI</span>
        </div>
    );
}
