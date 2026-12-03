import { isRedAlert } from "../mocks/air.ts";

export default function RedAlertBanner({ level }: { level: number }) {
    if (!isRedAlert(level)) return null;

    return (
        <p className="alert-banner" role="alert">
            RED ALERT – sulfur level at {level}%: stay in the shelter.
        </p>
    );
}
