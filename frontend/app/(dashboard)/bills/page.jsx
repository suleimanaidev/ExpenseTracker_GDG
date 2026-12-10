import { redirect } from 'next/navigation';

export default function BillsRoute() {
  redirect('/transactions?view=bills');
}
