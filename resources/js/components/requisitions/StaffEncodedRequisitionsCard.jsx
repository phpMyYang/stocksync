import { ClipboardList } from 'lucide-react';
import { ServerPagination } from '../ui/Pagination';
import { getRowOffset } from '../ui/TableUtils';
import { CardHeader } from '../ui/Card';
import EmptyState from '../ui/EmptyState';
import { usePreferences } from '../../contexts/PreferencesContext';

export default function StaffEncodedRequisitionsCard({ myEncoded = null }) {
    const { t } = usePreferences();
    const encodedRows = Array.isArray(myEncoded) ? myEncoded : myEncoded?.data || [];
    const encodedOffset = getRowOffset(myEncoded);

    const getStatusLabel = (st) => {
        const key = `portal.status_${st}`;
        const translated = t(key);
        return translated === key ? String(st).replaceAll('_', ' ') : translated;
    };

    const statusBadgeClass = (st) => {
        if (st === 'released' || st === 'approved' || st === 'ready_for_pickup') {
            return 'bg-emerald-100 text-emerald-800';
        }
        if (st === 'rejected') return 'bg-rose-100 text-rose-700';
        if (st === 'partially_approved') return 'bg-blue-100 text-blue-800';
        return 'bg-amber-100 text-amber-800';
    };

    return (
        <div className="ss-card mb-6 overflow-hidden">
            <CardHeader
                icon={ClipboardList}
                title={t('staff.req.encoded_title')}
                subtitle={t('staff.req.encoded_sub')}
                tone="amber"
            />
            <div className="ss-card-body">
                <div className="ss-table-wrap">
                    <table className="ss-table min-w-[680px]">
                        <thead>
                            <tr>
                                <th className="ss-th-num">#</th>
                                <th>{t('staff.req.col_ref_dept')}</th>
                                <th>{t('staff.req.col_requester')}</th>
                                <th>{t('staff.req.col_items')}</th>
                                <th>{t('staff.req.col_status')}</th>
                            </tr>
                        </thead>
                        <tbody>
                            {encodedRows.map((req, idx) => (
                                <tr key={req.id} className="align-top">
                                    <td className="ss-td-num">{encodedOffset + idx + 1}</td>
                                    <td className="py-2.5 pr-3">
                                        <div className="font-mono font-bold text-slate-900">
                                            {req.reference_number}
                                        </div>
                                        <div className="text-xs text-slate-500">
                                            {req.department?.name} ({req.department?.code})
                                        </div>
                                    </td>
                                    <td className="py-2.5 px-3">
                                        <div className="font-semibold text-slate-800">
                                            {req.requester_name}
                                        </div>
                                        {req.purpose && (
                                            <div className="text-[11px] text-slate-400 line-clamp-1">
                                                {req.purpose}
                                            </div>
                                        )}
                                    </td>
                                    <td className="py-2.5 px-3 text-xs">
                                        {(req.items || []).map((i) => (
                                            <div key={i.id}>
                                                <strong>{i.requested_qty}</strong>{' '}
                                                {i.product?.unit_of_measure} {i.product?.name}
                                                {i.approved_qty !== null && (
                                                    <span className="text-[11px] text-emerald-700 ml-1">
                                                        (Appr: {i.approved_qty})
                                                    </span>
                                                )}
                                            </div>
                                        ))}
                                    </td>
                                    <td className="py-2.5 pl-3 ss-td-nowrap">
                                        <span
                                            className={`uppercase px-2 py-0.5 rounded-full text-[10px] font-bold ${statusBadgeClass(
                                                req.status
                                            )}`}
                                        >
                                            {getStatusLabel(req.status)}
                                        </span>
                                        {req.review_remarks && (
                                            <p className="text-[11px] text-slate-500 mt-1 max-w-[220px] break-words">
                                                {req.review_remarks}
                                            </p>
                                        )}
                                    </td>
                                </tr>
                            ))}
                            {encodedRows.length === 0 && (
                                <tr>
                                    <td colSpan={5} className="ss-td-empty">
                                        <EmptyState
                                            icon={ClipboardList}
                                            tone="amber"
                                            compact
                                            title={t('staff.req.encoded_empty_title')}
                                            description={t('staff.req.encoded_empty_desc')}
                                        />
                                    </td>
                                </tr>
                            )}
                        </tbody>
                    </table>
                </div>
            </div>
            <ServerPagination
                paginator={myEncoded}
                pageName="encoded_page"
                perPageParam="encoded_per_page"
                itemLabel={t('staff.stock.item_requests')}
            />
        </div>
    );
}
