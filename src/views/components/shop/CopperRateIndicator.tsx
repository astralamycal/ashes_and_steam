import type { CopperValue } from "../../api/shopTypes.ts";
import { formatCopper, formatPercent } from "../../utils/money.ts";

export default function CopperRateIndicator({ value, trend }: CopperValue) {
    return (
        <p>
            Cours du cuivre : {formatCopper(value)} ({formatPercent(Number(trend), 2)})
        </p>
    );
}
