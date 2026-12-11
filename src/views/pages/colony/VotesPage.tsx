import { useCallback, useState } from "react";
import { useOutletContext, Link } from "react-router";
import { type DecreeDto, type UserVoteDto } from "../../../shared/dto/index.ts";
import Card from "../../components/ui/Card.tsx";
import Loaded from "../../components/ui/Loaded.tsx";
import Message from "../../components/ui/Message.tsx";
import Pagination from "../../components/ui/Pagination.tsx";
import type { Role } from "../../components/layout/sidebarItems.ts";
import { useApi } from "../../hooks/useApi.ts";
import "../../assets/styles/votes.css";

// `/me` ne renvoie plus les votes depuis les DTO : on les lit dans l'export du compte.
export type MyVotes = { votes: UserVoteDto[] };

// Le serveur garde `open` à vrai après la date de fin : on compare aussi la date.
export const isOpen = ({ open, expiration }: DecreeDto) =>
    open && new Date(expiration) > new Date();

function linkLabel(decree: DecreeDto, voted: boolean) {
    if (!isOpen(decree)) return "Résultats";
    return voted ? "Déjà voté" : "Voter";
}

export function DecreeList({
    title,
    items,
    votedIds = [],
    perPage = Math.max(1, items.length),
}: {
    title: string;
    items: DecreeDto[];
    votedIds?: number[];
    // Cartes par page : tout par défaut, moins quand l'écran ne peut pas tout montrer.
    perPage?: number;
}) {
    const [page, setPage] = useState(0);
    const current = Math.min(page, Math.max(0, Math.ceil(items.length / perPage) - 1));
    const shown = items.slice(current * perPage, (current + 1) * perPage);

    return (
        <section className="vote-group">
            <h2>{title}</h2>
            {items.length === 0 ? (
                <Message variant="empty">Aucun vote ici.</Message>
            ) : (
                <ul className="vote-list">
                    {shown.map((decree) => {
                        const label = linkLabel(decree, votedIds.includes(decree.id));
                        return (
                            <li key={decree.id}>
                                <Card
                                    title={decree.title}
                                    actions={
                                        <Link
                                            to={`/votes/${decree.id}`}
                                            aria-label={`${label} : ${decree.title}`}
                                        >
                                            {label}
                                        </Link>
                                    }
                                />
                            </li>
                        );
                    })}
                </ul>
            )}
            {items.length > perPage && (
                <Pagination
                    noun="Votes"
                    total={items.length}
                    limit={perPage}
                    offset={current * perPage}
                    onChange={(offset) => setPage(Math.floor(offset / perPage))}
                />
            )}
        </section>
    );
}

// Hauteur d'un groupe de `rows` rangées : titre, cartes, pagination si tout ne tient pas.
type Sizes = { head: number; card: number; gap: number; pager: number; empty: number };
function groupHeight(rows: number, needed: number, { head, card, gap, pager, empty }: Sizes) {
    if (needed === 0) return head + empty;
    return head + rows * card + (rows - 1) * gap + (rows < needed ? pager : 0);
}

// Rangées accordées à chaque groupe pour que la page tienne dans `space` : on retire une
// rangée au groupe le plus long jusqu'à ce que tout tienne (au moins une rangée chacun).
// À égalité, « Terminés » cède avant « En cours ».
export function allocateRows(space: number, needed: number[], sizes: Sizes, between: number) {
    const rows = [...needed];
    const total = () =>
        rows.reduce((sum, r, i) => sum + groupHeight(r, needed[i], sizes), 0) +
        between * (rows.length - 1);
    while (total() > space) {
        const longest = rows.lastIndexOf(Math.max(...rows));
        if (rows[longest] <= 1) break;
        rows[longest] -= 1;
    }
    return rows;
}

// Sur tablette et ordinateur, la page des votes tient dans l'écran : chaque groupe garde les
// cartes qui y tiennent et se feuillette au-delà. Sur mobile, la page défile.
function useVotePages(counts: number[]) {
    const [perPage, setPerPage] = useState<number[] | null>(null);
    const key = counts.join(",");
    const ref = useCallback(
        (box: HTMLElement | null) => {
            if (!box) return;
            const measure = () => {
                if (window.matchMedia("(max-width: 767px)").matches) {
                    setPerPage(null);
                    return;
                }
                const list = box.querySelector<HTMLElement>(".vote-list");
                const item = list?.querySelector<HTMLElement>(":scope > li");
                const title = box.querySelector<HTMLElement>(".vote-group > h2");
                const groups = box.querySelectorAll<HTMLElement>(".vote-group");
                if (!list || !item || !title) return;
                const style = getComputedStyle(list);
                const columns = style.gridTemplateColumns.split(" ").length;
                const sizes = {
                    head: title.offsetHeight + parseFloat(getComputedStyle(title).marginBottom),
                    card: item.offsetHeight,
                    gap: parseFloat(style.rowGap) || 0,
                    pager: 52,
                    empty: 24,
                };
                const between = groups[1] ? parseFloat(getComputedStyle(groups[1]).marginTop) : 0;
                const needed = key.split(",").map((n) => Math.ceil(Number(n) / columns));
                const rows = allocateRows(box.clientHeight, needed, sizes, between);
                setPerPage(rows.map((r) => Math.max(1, r * columns)));
            };
            const observer = new ResizeObserver(measure);
            observer.observe(box);
            return () => observer.disconnect();
        },
        [key],
    );
    return [ref, perPage] as const;
}

function VoteGroups({
    open,
    closed,
    votedIds,
}: {
    open: DecreeDto[];
    closed: DecreeDto[];
    votedIds?: number[];
}) {
    const [fit, perPage] = useVotePages([open.length, closed.length]);
    return (
        <div className="vote-groups" ref={fit}>
            <DecreeList title="En cours" items={open} votedIds={votedIds} perPage={perPage?.[0]} />
            <DecreeList
                title="Terminés"
                items={closed}
                votedIds={votedIds}
                perPage={perPage?.[1]}
            />
        </div>
    );
}

export default function VotesPage() {
    const connected = (useOutletContext<Role>() ?? "Guest") !== "Guest";
    const decrees = useApi<DecreeDto[]>("/decrees");
    const me = useApi<MyVotes>(connected ? "/me/export" : null);
    const votedIds = me.data?.votes.map((item) => item.decreeId);

    return (
        <section className="votes">
            <h1>Les votes</h1>
            <Loaded state={decrees}>
                {(list) => (
                    <VoteGroups
                        open={list.filter(isOpen)}
                        closed={list.filter((decree) => !isOpen(decree))}
                        votedIds={votedIds}
                    />
                )}
            </Loaded>
        </section>
    );
}
