import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Search, Activity, Download } from 'lucide-react';
import { detectionsApi } from '@/services/api';
import { useNotification } from '@/contexts/NotificationContext';
import { Card, Badge, Button, EmptyState, TableSkeleton } from '@/components/ui';
import type { DetectionEvent } from '@/types';

export default function DetectionHistoryPage() {
  const { notify } = useNotification();
  const [search, setSearch] = useState('');
  const [startDate, setStartDate] = useState('');
  const [endDate, setEndDate] = useState('');
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const [events, setEvents] = useState<DetectionEvent[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchDetections = (p = page) => {
    setLoading(true);
    const params: Record<string, string> = { page: String(p), per_page: '20' };
    if (search) params.search = search;
    if (startDate) params.start_date = startDate;
    if (endDate) params.end_date = endDate;

    detectionsApi
      .list(params)
      .then((res) => {
        if (res?.data?.data) {
          setEvents(res.data.data);
          setTotal(res.data.total || 0);
        } else {
          setEvents([]);
          setTotal(0);
        }
      })
      .catch(() => {
        setEvents([]);
        setTotal(0);
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    fetchDetections(1);
  }, []);

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl sm:text-3xl font-bold text-text-primary">Detection History</h1>
          <p className="text-sm text-text-secondary mt-1">
            View all sound detection events synchronized from your desktop agent.
          </p>
        </div>
        <Button
          variant="secondary"
          size="sm"
          icon={<Download className="w-4 h-4" />}
          onClick={() => notify('info', 'Export unavailable', 'Export will be available when detection data exists.')}
        >
          Export
        </Button>
      </div>

      {/* Filters */}
      <Card className="flex flex-col md:flex-row gap-3">
        <div className="relative flex-1">
          <Search className="w-4 h-4 text-text-muted absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            placeholder="Search detections..."
            className="w-full bg-bg-elevated border border-border rounded-lg pl-9 pr-4 py-2 text-sm text-text-primary placeholder:text-text-muted focus:outline-none focus:border-accent-primary"
          />
        </div>
        <input
          type="date"
          value={startDate}
          onChange={(e) => setStartDate(e.target.value)}
          className="bg-bg-elevated border border-border text-text-primary rounded-lg px-3 py-2 text-sm"
        />
        <input
          type="date"
          value={endDate}
          onChange={(e) => setEndDate(e.target.value)}
          className="bg-bg-elevated border border-border text-text-primary rounded-lg px-3 py-2 text-sm"
        />
        <Button onClick={() => fetchDetections(1)}>Apply</Button>
      </Card>

      {/* Table or Empty State */}
      {loading ? (
        <Card>
          <TableSkeleton rows={5} />
        </Card>
      ) : events.length === 0 ? (
        <Card>
          <EmptyState
            icon={<Activity className="w-7 h-7" />}
            title="No detections yet"
            description="Sound detection events will appear here once the desktop agent is connected and monitoring."
            action={
              <Link to="/dashboard/agent">
                <Button>Connect Desktop Agent</Button>
              </Link>
            }
          />
        </Card>
      ) : (
        <Card className="p-0 overflow-x-auto">
          <table className="w-full text-sm text-left">
            <thead className="bg-bg-elevated text-text-secondary text-xs uppercase border-b border-border">
              <tr>
                <th className="px-4 py-3">Sound</th>
                <th className="px-4 py-3">Time</th>
                <th className="px-4 py-3">Confidence</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Device</th>
                <th className="px-4 py-3">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border">
              {events.map((ev) => {
                const pct = Math.round(ev.confidence * 100);
                const confColor =
                  pct >= 80 ? 'text-success' : pct >= 50 ? 'text-warning' : 'text-danger';
                return (
                  <tr key={ev.id} className="hover:bg-bg-elevated/40">
                    <td className="px-4 py-3 font-medium">{ev.sound_name || ev.sound_profile_id}</td>
                    <td className="px-4 py-3 text-text-secondary">
                      {new Date(ev.detected_at).toLocaleString()}
                    </td>
                    <td className={`px-4 py-3 font-semibold ${confColor}`}>{pct}%</td>
                    <td className="px-4 py-3 text-text-secondary">{ev.action_performed}</td>
                    <td className="px-4 py-3 text-text-secondary">{ev.device_name || '—'}</td>
                    <td className="px-4 py-3">
                      <Badge variant="success">Logged</Badge>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>

          <div className="flex items-center justify-between px-4 py-3 border-t border-border text-xs text-text-secondary">
            <span>Showing {events.length} of {total} results</span>
            <div className="flex gap-2">
              <Button
                variant="ghost"
                size="sm"
                disabled={page <= 1}
                onClick={() => {
                  const p = page - 1;
                  setPage(p);
                  fetchDetections(p);
                }}
              >
                Previous
              </Button>
              <Button
                variant="ghost"
                size="sm"
                disabled={events.length < 20}
                onClick={() => {
                  const p = page + 1;
                  setPage(p);
                  fetchDetections(p);
                }}
              >
                Next
              </Button>
            </div>
          </div>
        </Card>
      )}
    </div>
  );
}
