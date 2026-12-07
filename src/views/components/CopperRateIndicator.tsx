import type { CopperValue } from "../shopTypes.ts";
import { formatCopper, formatPercent } from "../money.ts";

export default function CopperRateIndicator({ value, trend }: CopperValue) {
    return (
        <p>
            Cours du cuivre : {formatCopper(value)} ({formatPercent(Number(trend), 2)})
        </p>
    );
}
