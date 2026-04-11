export default function ConcentricRings({
    calEaten, calTarget, proEaten, proTarget, carEaten, carTarget, fatEaten, fatTarget
}: any) {
    const rCal = 56; const cCal = 2 * Math.PI * rCal;
    const rPro = 40; const cPro = 2 * Math.PI * rPro;
    const rCar = 27; const cCar = 2 * Math.PI * rCar;
    const rFat = 15; const cFat = 2 * Math.PI * rFat;

    const calcDash = (e: number, t: number, c: number) => {
        const pct = Math.min(e / (t || 1), 1);
        return c * pct;
    };

    const isOver = calEaten > calTarget * 1.05;
    const colorCal = isOver ? "#FF5C5C" : "#FF9B3D";

    return (
        <div className="relative w-[140px] h-[140px] flex items-center justify-center">
            <svg width="140" height="140" viewBox="0 0 140 140" className="absolute" style={{ transform: "rotate(-90deg)" }}>
                {/* Calories */}
                <circle cx="70" cy="70" r={rCal} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="14" />
                <circle cx="70" cy="70" r={rCal} fill="none" stroke={colorCal} strokeWidth="14" strokeDasharray={cCal} strokeDashoffset={cCal - calcDash(calEaten, calTarget, cCal)} strokeLinecap="round" className="transition-all duration-1000 ease-out" />
                {/* Protein */}
                <circle cx="70" cy="70" r={rPro} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="9" />
                <circle cx="70" cy="70" r={rPro} fill="none" stroke="#B8FF57" strokeWidth="9" strokeDasharray={cPro} strokeDashoffset={cPro - calcDash(proEaten, proTarget, cPro)} strokeLinecap="round" className="transition-all duration-1000 ease-out" />
                {/* Carbs */}
                <circle cx="70" cy="70" r={rCar} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="6" />
                <circle cx="70" cy="70" r={rCar} fill="none" stroke="#60C4FF" strokeWidth="6" strokeDasharray={cCar} strokeDashoffset={cCar - calcDash(carEaten, carTarget, cCar)} strokeLinecap="round" className="transition-all duration-1000 ease-out" />
                {/* Fat */}
                <circle cx="70" cy="70" r={rFat} fill="none" stroke="rgba(255,255,255,0.06)" strokeWidth="5" />
                <circle cx="70" cy="70" r={rFat} fill="none" stroke="#FF6B9D" strokeWidth="5" strokeDasharray={cFat} strokeDashoffset={cFat - calcDash(fatEaten, fatTarget, cFat)} strokeLinecap="round" className="transition-all duration-1000 ease-out" />
            </svg>
            <div className="absolute flex flex-col items-center">
                <div className="text-[10px] font-bold text-[#F0F2FF]">{Math.round((calEaten / (calTarget || 1)) * 100)}%</div>
            </div>
        </div>
    );
}
