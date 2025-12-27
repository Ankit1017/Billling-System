import { useParams, useNavigate } from 'react-router-dom';
import { useKeyboard } from '../../context/useKeyboard';
import KeyboardSettingsPage from '../Settings/KeyboardSettingPage'; 
import TaxPage from '../Taxes/TaxPage';       // ⬅️  import it
import CustomerPage from '../Customers/CustomerPage';
import ProductPage from '../Products/ProductPage';
import InvoicePage from '../Invoices/InvoicePage';
import KeyboardLedgerPage from '../Ledger/KeyboardLedgerPage';
import KeyboardQuotationPage from '../quotations/KeyboardQuotationPage';

export default function PageShell() {
  const { pageName } = useParams();
  const nav          = useNavigate();

  useKeyboard({
    onKey(e) {
      if (e.key === 'Escape') {
        nav(-1);
        return true;
      }
      return false;
    },
  });

  /* simple page map – expand as you build more screens */

  if (pageName === 'settings') return <KeyboardSettingsPage />;
  if (pageName === 'taxes') return <TaxPage />;
  if (pageName === 'customers') return <CustomerPage/>;
  if (pageName === 'product') return <ProductPage/>;
  if (pageName === 'invoices') return <InvoicePage/>;
  if (pageName === 'ledger')return <KeyboardLedgerPage/>
  if (pageName === 'quotations')return <KeyboardQuotationPage/>
  if (pageName === 'estimated-invoices')return <KeyboardQuotationPage/>
  /* default placeholder for the other routes */
  return (
    <div style={{ padding: '2rem', textAlign: 'center' }}>
      <h1>{pageName?.toUpperCase()}</h1>
      <p>Press Esc to return to the main menu.</p>
    </div>
  );
}
