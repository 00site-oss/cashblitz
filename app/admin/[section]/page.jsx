'use client';
import { use } from 'react';
import { notFound } from 'next/navigation';
import * as A from '@/components/admin/sections';
import * as B from '@/components/admin/sections2';
import ImportPage from '@/components/admin/ImportPage';

const PAGES = { users: A.Users, tickets: A.Tickets, chat: A.Chat, withdrawals: A.Withdrawals, held: A.Held, promos: A.Promos, leaderboard: A.Contests, logs: A.Logs, postbacks: A.Postbacks,
  rewards: B.Rewards, payouts: B.Payouts, giftbit: B.Giftbit, walls: B.Walls, event: B.SpinEvent, settings: B.Settings, import: ImportPage };

export default function Section({ params }) {
  const { section } = use(params);
  const P = PAGES[section];
  if (!P) notFound();
  return <P />;
}
