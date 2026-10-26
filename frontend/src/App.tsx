
import { useState } from 'react';
import {
  LayoutDashboard,
  ArrowLeftRight,
  Wallet,
  CreditCard,
  Tags,
  ChartNoAxesCombined,
  Settings,
  Search,
  Bell,
  Plus,
  ArrowUpRight,
  ArrowDownRight,
  MoreHorizontal,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  Menu,
  X,
} from 'lucide-react';
import './App.css';

const navigation = [
  { label: 'Visão geral', icon: LayoutDashboard },
  { label: 'Transações', icon: ArrowLeftRight },
  { label: 'Contas', icon: Wallet },
  { label: 'Cartões', icon: CreditCard },
  { label: 'Categorias', icon: Tags },
  { label: 'Relatórios', icon: ChartNoAxesCombined },
];

const transactions = [
  {
    name: 'Salário',
    category: 'Renda mensal',
    date: '23 Out, 2026',
    amount: 3000,
    type: 'income',
    initials: 'S',
    color: 'green',
  },
  {
    name: 'Supermercado',
    category: 'Alimentação',
    date: '23 Out, 2026',
    amount: -85.5,
    type: 'expense',
    initials: 'S',
    color: 'orange',
  },
  {
    name: 'Compras no cartão',
    category: 'Compras',
    date: '22 Out, 2026',
    amount: -100,
    type: 'expense',
    initials: 'C',
    color: 'purple',
  },
  {
    name: 'Farmácia',
    category: 'Saúde',
    date: '21 Out, 2026',
    amount: -25,
    type: 'expense',
    initials: 'F',
    color: 'blue',
  },
];

const chartData = [
  { month: 'Mai', income: 65, expense: 34 },
  { month: 'Jun', income: 82, expense: 42 },
  { month: 'Jul', income: 72, expense: 38 },
  { month: 'Ago', income: 92, expense: 47 },
  { month: 'Set', income: 76, expense: 40 },
  { month: 'Out', income: 100, expense: 35 },
];

function currency(value: number) {
  return value.toLocaleString('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  });
}

function App() {
  const [activePage, setActivePage] = useState('Visão geral');
  const [period, setPeriod] = useState('Este mês');
  const [menuOpen, setMenuOpen] = useState(false);

  const pageTitles: Record<string, string> = {
    'Visão geral': 'Visão geral',
    Transações: 'Transações',
    Contas: 'Minhas contas',
    Cartões: 'Meus cartões',
    Categorias: 'Categorias',
    Relatórios: 'Relatórios financeiros',
    Configurações: 'Configurações',
  };

  return (
    <div className="app-shell">
      {menuOpen && (
        <button
          className="sidebar-backdrop"
          aria-label="Fechar menu"
          onClick={() => setMenuOpen(false)}
        />
      )}

      <aside className={`sidebar ${menuOpen ? 'sidebar-open' : ''}`}>
        <div className="brand">
          <div className="brand-mark">
            <Wallet size={23} strokeWidth={2.2} />
          </div>
          <span>finflow<span className="brand-dot">.</span></span>
          <button
            className="mobile-close"
            aria-label="Fechar menu"
            onClick={() => setMenuOpen(false)}
          >
            <X size={20} />
          </button>
        </div>

        <div className="workspace-label">MENU PRINCIPAL</div>

        <nav className="nav-list">
          {navigation.map(({ label, icon: Icon }) => (
            <button
              key={label}
              className={`nav-item ${activePage === label ? 'active' : ''}`}
              onClick={() => {
                setActivePage(label);
                setMenuOpen(false);
              }}
            >
              <Icon size={19} />
              <span>{label}</span>
              {label === 'Transações' && <span className="nav-count">4</span>}
            </button>
          ))}
        </nav>

        <div className="sidebar-bottom">
          <div className="help-card">
            <div className="help-icon"><CircleHelp size={19} /></div>
            <strong>Precisa de ajuda?</strong>
            <p>Estamos aqui para ajudar você a organizar suas finanças.</p>
            <button onClick={() => window.alert('Central de ajuda em breve.')}>
              Acessar suporte <ArrowUpRight size={15} />
            </button>
          </div>

          <button
            className={`nav-item ${activePage === 'Configurações' ? 'active' : ''}`}
            onClick={() => {
              setActivePage('Configurações');
              setMenuOpen(false);
            }}
          >
            <Settings size={19} />
            <span>Configurações</span>
          </button>

          <div className="profile">
            <div className="avatar">JF</div>
            <div className="profile-info">
              <strong>Jade Ferreira</strong>
              <span>Conta pessoal</span>
            </div>
            <MoreHorizontal size={20} className="profile-more" />
          </div>
        </div>
      </aside>

      <main className="main-content">
        <header className="topbar">
          <div className="topbar-left">
            <button
              className="mobile-menu"
              aria-label="Abrir menu"
              onClick={() => setMenuOpen(true)}
            >
              <Menu size={22} />
            </button>
            <div className="breadcrumb">
              <span>FinFlow</span>
              <span className="breadcrumb-separator">/</span>
              <strong>{pageTitles[activePage] ?? activePage}</strong>
            </div>
          </div>

          <div className="topbar-actions">
            <button className="icon-button search-button" aria-label="Pesquisar">
              <Search size={19} />
            </button>
            <button className="icon-button notification-button" aria-label="Notificações">
              <Bell size={19} />
              <span />
            </button>
            <div className="topbar-divider" />
            <div className="topbar-avatar">JF</div>
          </div>
        </header>

        <div className="page-content">
          <section className="welcome-row">
            <div>
              <div className="eyebrow">
                <span className="status-dot" />
                SEU ESPAÇO FINANCEIRO
              </div>
              <h1>{activePage === 'Visão geral' ? 'Bom dia, Jade' : pageTitles[activePage]}</h1>
              <p className="page-subtitle">
                {activePage === 'Visão geral'
                  ? 'Aqui está um resumo de como estão suas finanças.'
                  : `Acompanhe e organize ${activePage.toLowerCase()} em um só lugar.`}
              </p>
            </div>

            <button
              className="primary-button"
              onClick={() => setActivePage('Transações')}
            >
              <Plus size={18} />
              Nova transação
            </button>
          </section>

          <section className="summary-grid">
            <article className="summary-card balance-card">
              <div className="card-heading">
                <span>Saldo total</span>
                <div className="metric-icon balance-icon"><Wallet size={19} /></div>
              </div>
              <div className="metric-value">R$ 3.789,50</div>
              <div className="metric-foot">
                <span className="metric-note">Saldo atual das suas contas</span>
              </div>
              <div className="balance-decoration decoration-one" />
              <div className="balance-decoration decoration-two" />
            </article>

            <article className="summary-card">
              <div className="card-heading">
                <span>Receitas</span>
                <div className="metric-icon income-icon"><ArrowDownRight size={19} /></div>
              </div>
              <div className="metric-value">R$ 3.000,00</div>
              <div className="metric-foot">
                <span className="metric-note">Total recebido no período</span>
              </div>
              <div className="mini-chart income-mini">
                {[28, 43, 35, 55, 42, 68, 52, 82, 62, 91, 72, 100].map((height, i) => (
                  <span key={i} style={{ height: `${height}%` }} />
                ))}
              </div>
            </article>

            <article className="summary-card">
              <div className="card-heading">
                <span>Despesas</span>
                <div className="metric-icon expense-icon"><ArrowUpRight size={19} /></div>
              </div>
              <div className="metric-value">R$ 210,50</div>
              <div className="metric-foot">
                <span className="metric-note">Total gasto no período</span>
              </div>
              <div className="mini-chart expense-mini">
                {[75, 48, 62, 38, 56, 31, 47, 28, 42, 22, 35, 30].map((height, i) => (
                  <span key={i} style={{ height: `${height}%` }} />
                ))}
              </div>
            </article>

            <article className="summary-card result-card">
              <div className="card-heading">
                <span>Resultado do período</span>
                <div className="metric-icon result-icon"><ChartNoAxesCombined size={19} /></div>
              </div>
              <div className="metric-value">R$ 2.789,50</div>
              <div className="metric-foot">
                <span className="result-indicator"><ArrowUpRight size={14} /> Positivo</span>
                <span className="metric-note">Receitas menos despesas</span>
              </div>
            </article>
          </section>

          <section className="dashboard-grid">
            <article className="panel chart-panel">
              <div className="panel-header">
                <div>
                  <h2>Visão financeira</h2>
                  <p>Compare suas receitas e despesas</p>
                </div>
                <button
                  className="select-button"
                  onClick={() => setPeriod(period === 'Este mês' ? 'Últimos 6 meses' : 'Este mês')}
                >
                  <CalendarDays size={16} />
                  {period}
                  <ChevronDown size={15} />
                </button>
              </div>

              <div className="chart-legend">
                <span><i className="legend-dot legend-income" /> Receitas</span>
                <span><i className="legend-dot legend-expense" /> Despesas</span>
              </div>

              <div className="chart-area">
                <div className="chart-y-labels">
                  <span>100%</span>
                  <span>75%</span>
                  <span>50%</span>
                  <span>25%</span>
                  <span>0%</span>
                </div>
                <div className="chart-plot">
                  {[100, 75, 50, 25, 0].map((line) => (
                    <div key={line} className="chart-gridline" style={{ bottom: `${line}%` }} />
                  ))}
                  <div className="bar-groups">
                    {chartData.map((item) => (
                      <div className="bar-group" key={item.month}>
                        <div className="bars">
                          <div className="bar bar-income" style={{ height: `${item.income}%` }} />
                          <div className="bar bar-expense" style={{ height: `${item.expense}%` }} />
                        </div>
                        <span className="bar-label">{item.month}</span>
                      </div>
                    ))}
                  </div>
                </div>
              </div>
              <div className="chart-caption">
                <span>Dados ilustrativos para visualização</span>
                <span>2026</span>
              </div>
            </article>

            <article className="panel account-panel">
              <div className="panel-header">
                <div>
                  <h2>Minhas contas</h2>
                  <p>Resumo das suas contas</p>
                </div>
                <button
                  className="text-link"
                  onClick={() => setActivePage('Contas')}
                >
                  Ver todas <ArrowUpRight size={15} />
                </button>
              </div>

              <div className="account-card">
                <div className="account-symbol"><Wallet size={20} /></div>
                <div className="account-description">
                  <strong>Conta principal</strong>
                  <span>Conta corrente</span>
                </div>
                <button className="more-button" aria-label="Mais opções">
                  <MoreHorizontal size={20} />
                </button>
              </div>

              <div className="account-balance">
                <span>Saldo disponível</span>
                <strong>R$ 3.789,50</strong>
              </div>

              <div className="account-divider" />

              <div className="account-footer">
                <span><span className="account-status-dot" /> Conta ativa</span>
                <button onClick={() => setActivePage('Contas')}>Detalhes <ArrowUpRight size={14} /></button>
              </div>
            </article>
          </section>

          <section className="panel transactions-panel">
            <div className="panel-header transaction-heading">
              <div>
                <h2>Transações recentes</h2>
                <p>Acompanhe suas últimas movimentações</p>
              </div>
              <button className="text-link" onClick={() => setActivePage('Transações')}>
                Ver todas <ArrowUpRight size={15} />
              </button>
            </div>

            <div className="transaction-table-wrap">
              <table className="transaction-table">
                <thead>
                  <tr>
                    <th>Descrição</th>
                    <th>Categoria</th>
                    <th>Data</th>
                    <th>Valor</th>
                    <th aria-label="Ações" />
                  </tr>
                </thead>
                <tbody>
                  {transactions.map((transaction) => (
                    <tr key={transaction.name}>
                      <td>
                        <div className="transaction-name">
                          <div className={`transaction-symbol ${transaction.color}`}>
                            {transaction.initials}
                          </div>
                          <strong>{transaction.name}</strong>
                        </div>
                      </td>
                      <td><span className="category-label">{transaction.category}</span></td>
                      <td className="transaction-date">{transaction.date}</td>
                      <td className={transaction.type === 'income' ? 'amount-income' : 'amount-expense'}>
                        {transaction.type === 'income' ? '+' : '−'} {currency(Math.abs(transaction.amount))}
                      </td>
                      <td><button className="more-button" aria-label={`Opções de ${transaction.name}`}><MoreHorizontal size={19} /></button></td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="transactions-footer">
              <span>Exibindo 4 transações de demonstração</span>
              <button onClick={() => setActivePage('Transações')}>Acessar transações <ArrowUpRight size={15} /></button>
            </div>
          </section>

          <footer className="page-footer">
            <span>© 2026 FinFlow</span>
            <span>Suas finanças, com mais clareza.</span>
          </footer>
        </div>
      </main>
    </div>
  );
}

export default App;
