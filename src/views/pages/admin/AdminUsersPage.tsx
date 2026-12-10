import { useState } from "react";
import type { AdminUserDto } from "../../../shared/dto/index.ts";
import { roleLabels, useAdminAction } from "../../adminApi.ts";
import { api } from "../../api.ts";
import Button from "../../components/Button.tsx";
import ConfirmDelete from "../../components/ConfirmDelete.tsx";
import FillerRows from "../../components/FillerRows.tsx";
import Loaded from "../../components/Loaded.tsx";
import Message from "../../components/Message.tsx";
import Pagination from "../../components/Pagination.tsx";
import { formatCopper } from "../../money.ts";
import { useApi } from "../../useApi.ts";
import { useFitCount } from "../../useFitCount.ts";
import "../../assets/styles/admin-users.css";

// Lignes affichées avant la mesure de l'écran, et sur tablette ou mobile.
const LIMIT = 6;
const CARDS = "(max-width: 1023px)";

// Exporte en CSV les habitants affichés (l'export complet demanderait une route du back).
function exportCsv(list: AdminUserDto[]) {
    const rows = list.map((u) => [u.username, u.email, roleLabels[u.role], u.wallet ?? ""]);
    const csv = [["Habitant", "E-mail", "Rôle", "Solde"], ...rows]
        .map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(";"))
        .join("\n");
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    link.download = "habitants.csv";
    link.click();
    URL.revokeObjectURL(link.href);
}

export default function AdminUsersPage() {
    const [offset, setOffset] = useState(0);
    const [role, setRole] = useState("");
    const [toDelete, setToDelete] = useState<AdminUserDto | null>(null);
    const [search, setSearch] = useState("");
    const [fit, limit] = useFitCount(LIMIT, "tbody tr", 1, CARDS);
    const users = useApi<{ users: AdminUserDto[]; total: number }>(
        `/admin/users?limit=${limit}&offset=${offset}${role && `&role=${role}`}`,
    );
    const action = useAdminAction(users.retry);

    const changeRole = (user: AdminUserDto, next: string) =>
        action.run(
            () => api(`/admin/users/${user.id}`, { method: "PATCH", body: { role: next } }),
            "Impossible de changer le rôle (un admin ne peut pas modifier le sien).",
        );

    return (
        <section className="admin-page admin-users admin-fit">
            <h1>Utilisateurs et rôles</h1>
            <p className="admin-subtitle">
                Attribuer les rôles Utilisateur, Éditeur et Admin · supprimer un compte
            </p>
            <div className="admin-toolbar">
                <label className="admin-toolbar-search">
                    <span className="visually-hidden">Rechercher un habitant</span>
                    <input
                        type="search"
                        placeholder="Rechercher un habitant…"
                        value={search}
                        onChange={(event) => setSearch(event.target.value)}
                    />
                </label>
                <label>
                    <span className="visually-hidden">Filtrer par rôle</span>
                    <select
                        value={role}
                        onChange={(event) => {
                            setRole(event.target.value);
                            setOffset(0);
                        }}
                    >
                        <option value="">Tous les rôles</option>
                        {Object.entries(roleLabels).map(([value, label]) => (
                            <option key={value} value={value}>
                                {label}
                            </option>
                        ))}
                    </select>
                </label>
                <button
                    type="button"
                    className="admin-export"
                    disabled={!users.data}
                    onClick={() => users.data && exportCsv(users.data.users)}
                >
                    Exporter (CSV)
                </button>
            </div>
            {action.error && <Message variant="error">{action.error}</Message>}
            <Loaded state={users}>
                {({ users: all, total }) => {
                    const list = all.filter((user) =>
                        `${user.username} ${user.email}`
                            .toLowerCase()
                            .includes(search.trim().toLowerCase()),
                    );
                    return (
                        <>
                            <div className="admin-fit-box" ref={fit}>
                                <table className="admin-table">
                                    <caption className="visually-hidden">
                                        Habitants de la colonie
                                    </caption>
                                    <thead>
                                        <tr>
                                            <th scope="col">Habitant</th>
                                            <th scope="col">E-mail</th>
                                            <th scope="col">Rôle</th>
                                            <th scope="col">Solde</th>
                                            <th scope="col">Inscrit le</th>
                                            <th scope="col">Actions</th>
                                        </tr>
                                    </thead>
                                    <tbody>
                                        {list.map((user) => (
                                            <tr key={user.id}>
                                                <th scope="row">{user.username}</th>
                                                <td>{user.email}</td>
                                                <td>
                                                    <select
                                                        aria-label={`Rôle de ${user.username}`}
                                                        value={user.role}
                                                        onChange={(event) =>
                                                            changeRole(user, event.target.value)
                                                        }
                                                    >
                                                        {Object.entries(roleLabels).map(
                                                            ([value, label]) => (
                                                                <option key={value} value={value}>
                                                                    {label}
                                                                </option>
                                                            ),
                                                        )}
                                                    </select>
                                                </td>
                                                <td>{formatCopper(user.wallet ?? "0")}</td>
                                                <td>N/A</td>
                                                <td>
                                                    <Button
                                                        className="button-danger"
                                                        aria-label={`Supprimer le compte de ${user.username}`}
                                                        onClick={() => setToDelete(user)}
                                                    >
                                                        Supprimer
                                                    </Button>
                                                </td>
                                            </tr>
                                        ))}
                                        <FillerRows
                                            count={limit - list.length}
                                            columns={7}
                                            empty={
                                                list.length === 0
                                                    ? "Aucun habitant ne correspond à la recherche."
                                                    : undefined
                                            }
                                        />
                                    </tbody>
                                </table>
                            </div>
                            <Pagination
                                noun="Habitants"
                                total={total}
                                limit={limit}
                                offset={offset}
                                onChange={setOffset}
                            />
                        </>
                    );
                }}
            </Loaded>
            <p className="admin-info">
                Chaque changement de rôle et chaque suppression de compte est inscrit dans le
                journal.
            </p>
            <ConfirmDelete
                message={`Supprimer le compte de ${toDelete?.username} ? Cette action est définitive.`}
                target={toDelete?.username ?? null}
                onClose={() => setToDelete(null)}
                onConfirm={() =>
                    toDelete &&
                    action.run(
                        () => api(`/admin/users/${toDelete.id}`, { method: "DELETE" }),
                        "Impossible de supprimer ce compte.",
                    )
                }
            />
        </section>
    );
}
