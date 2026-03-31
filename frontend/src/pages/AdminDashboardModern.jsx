import { useState, useEffect, useCallback } from 'react';
import { ethers } from 'ethers';
import { toast } from 'react-toastify';
import { useWeb3 } from '../context/Web3Context';
import { FaPlus, FaTree, FaCoins, FaUserShield, FaLock, FaChartLine, FaEthereum, FaWallet, FaSync, FaCog, FaChartBar } from 'react-icons/fa';
import '../styles/modern.css';

const AdminDashboardModern = () => {
  const { contract, account } = useWeb3();
  const [isAdmin, setIsAdmin] = useState(false);
  const [checkingRole, setCheckingRole] = useState(true);
  const [activeTab, setActiveTab] = useState('overview');
  const [pendingWithdrawal, setPendingWithdrawal] = useState('0');
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [graveyards, setGraveyards] = useState([]);
  const [stats, setStats] = useState({
    totalGraveyards: 0,
    totalGraves: 0,
    reservedGraves: 0,
    availableGraves: 0,
    totalRevenue: '0'
  });

  // Check admin status
  useEffect(() => {
    const checkAdminStatus = async () => {
      if (contract && account) {
        try {
          const adminStatus = await contract.isAdmin(account);
          setIsAdmin(adminStatus);
        } catch (error) {
          console.error('Error checking admin status:', error);
          setIsAdmin(false);
        }
      } else {
        setIsAdmin(false);
      }
      setCheckingRole(false);
    };

    checkAdminStatus();
  }, [contract, account]);

  // Fetch all data
  const fetchAllData = useCallback(async () => {
    if (!contract || !account) return;

    setRefreshing(true);
    try {
      await Promise.all([
        fetchPendingWithdrawal(),
        fetchStats(),
        fetchGraveyards()
      ]);
    } catch (error) {
      console.error('Error fetching data:', error);
    } finally {
      setRefreshing(false);
    }
  }, [contract, account]);

  // Fetch data if admin
  useEffect(() => {
    if (isAdmin && contract && account) {
      fetchAllData();
    }
  }, [isAdmin, contract, account, fetchAllData]);

  const fetchPendingWithdrawal = async () => {
    try {
      const amount = await contract.getPendingWithdrawal(account);
      setPendingWithdrawal(amount.toString());
    } catch (error) {
      console.error('Error fetching pending withdrawal:', error);
    }
  };

  const fetchStats = async () => {
    try {
      const totalGraveyards = await contract.getTotalGraveyards();
      const totalGraves = await contract.getTotalGraves();

      let reservedCount = 0;
      let totalRevenueWei = BigInt(0);

      for (let i = 1; i <= Number(totalGraveyards); i++) {
        try {
          const graveyard = await contract.getGraveyard(i);
          const graveIds = graveyard.graveIds || [];

          for (const graveId of graveIds) {
            try {
              const grave = await contract.getGrave(graveId);
              if (grave.reserved) {
                reservedCount++;
                totalRevenueWei += BigInt(grave.price.toString());
              }
            } catch (e) {}
          }
        } catch (e) {}
      }

      setStats({
        totalGraveyards: Number(totalGraveyards),
        totalGraves: Number(totalGraves),
        reservedGraves: reservedCount,
        availableGraves: Number(totalGraves) - reservedCount,
        totalRevenue: totalRevenueWei.toString()
      });
    } catch (error) {
      console.error('Error fetching stats:', error);
    }
  };

  const fetchGraveyards = async () => {
    try {
      const totalGraveyards = await contract.getTotalGraveyards();
      const graveyardsList = [];

      for (let i = 1; i <= Number(totalGraveyards); i++) {
        try {
          const graveyard = await contract.getGraveyard(i);
          const graveIds = graveyard.graveIds || [];

          let reservedCount = 0;
          for (const graveId of graveIds) {
            try {
              const grave = await contract.getGrave(graveId);
              if (grave.reserved) reservedCount++;
            } catch (e) {}
          }

          graveyardsList.push({
            id: Number(graveyard.id),
            name: graveyard.name,
            location: graveyard.location,
            owner: graveyard.owner,
            numPlots: Number(graveyard.numPlots),
            currentGraves: graveIds.length,
            reservedGraves: reservedCount,
            active: graveyard.active,
            isOwner: graveyard.owner.toLowerCase() === account.toLowerCase()
          });
        } catch (e) {}
      }

      setGraveyards(graveyardsList);
    } catch (error) {
      console.error('Error fetching graveyards:', error);
    }
  };

  const handleWithdraw = async () => {
    if (!contract) return;

    setLoading(true);
    try {
      const tx = await contract.withdraw();
      toast.info('Withdrawal transaction submitted...');
      await tx.wait();
      toast.success('Funds withdrawn successfully!');
      await fetchPendingWithdrawal();
    } catch (error) {
      console.error('Error withdrawing funds:', error);
      toast.error(error.reason || 'Failed to withdraw funds');
    } finally {
      setLoading(false);
    }
  };

  // Loading state
  if (checkingRole) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="text-center">
          <div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600 mx-auto mb-4"></div>
          <p className="text-xl text-gray-600 font-serif">Verifying admin access...</p>
        </div>
      </div>
    );
  }

  // Not connected
  if (!account) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 text-center py-16 px-8 max-w-md">
          <FaWallet className="text-6xl mx-auto text-gray-300 mb-6" />
          <h3 className="text-2xl font-serif font-bold text-gray-900 mb-3">Wallet Not Connected</h3>
          <p className="text-gray-600">Please connect your wallet to access the admin dashboard.</p>
        </div>
      </div>
    );
  }

  // Access Denied
  if (!isAdmin) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50 py-12">
        <div className="bg-white rounded-xl shadow-sm border border-gray-200 text-center py-16 px-8 max-w-md">
          <FaLock className="text-6xl mx-auto text-red-400 mb-6" />
          <h3 className="text-3xl font-serif font-bold text-gray-900 mb-3">Access Denied</h3>
          <p className="text-lg text-gray-600 mb-6">You do not have administrator privileges.</p>
          <div className="bg-red-50 border border-red-200 rounded-lg p-4 mb-6">
            <p className="text-xs text-red-600 font-mono">{account}</p>
          </div>
          <a href="/graveyards" className="btn-modern btn-primary-modern">Return to Sanctums</a>
        </div>
      </div>
    );
  }

  // Admin Dashboard
  return (
    <div className="min-h-screen bg-gray-50 pb-12">
      {/* Professional Header */}
      <div className="bg-primary-900 border-b-4 border-accent-500">
        <div className="max-w-7xl mx-auto px-6 py-12">
          <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div>
              <div className="flex items-center gap-3 mb-3">
                <div className="bg-accent-500 p-3 rounded-lg">
                  <FaUserShield className="text-3xl text-white" />
                </div>
                <div>
                  <h1 className="text-3xl md:text-4xl font-serif font-bold text-white">Admin Control Panel</h1>
                  <p className="text-primary-200 text-sm mt-1">System Management & Operations</p>
                </div>
              </div>
            </div>
            <button
              onClick={fetchAllData}
              disabled={refreshing}
              className="btn-modern bg-white text-primary-700 hover:bg-gray-100 flex items-center gap-2 shadow-lg"
            >
              <FaSync className={refreshing ? 'animate-spin' : ''} />
              Refresh Data
            </button>
          </div>
        </div>
      </div>

      <div className="max-w-7xl mx-auto px-6 -mt-6">
        {/* Stats Cards */}
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4 mb-8">
          <StatCardModern
            icon={<FaTree />}
            label="Sacred Grounds"
            value={stats.totalGraveyards}
            bg="bg-primary-50"
            iconBg="bg-primary-100"
            iconColor="text-primary-600"
          />
          <StatCardModern
            icon={<FaChartBar />}
            label="Total Plots"
            value={stats.totalGraves}
            bg="bg-blue-50"
            iconBg="bg-blue-100"
            iconColor="text-blue-600"
          />
          <StatCardModern
            icon={<FaCoins />}
            label="Reserved"
            value={stats.reservedGraves}
            bg="bg-accent-50"
            iconBg="bg-accent-100"
            iconColor="text-accent-600"
          />
          <StatCardModern
            icon={<FaChartLine />}
            label="Available"
            value={stats.availableGraves}
            bg="bg-green-50"
            iconBg="bg-green-100"
            iconColor="text-green-600"
          />
          <StatCardModern
            icon={<FaEthereum />}
            label="Withdrawable"
            value={`${parseFloat(ethers.formatEther(pendingWithdrawal)).toFixed(3)} ETH`}
            bg="bg-amber-50"
            iconBg="bg-amber-100"
            iconColor="text-amber-600"
          />
        </div>

        {/* Tabs */}
        <div className="mb-8">
          <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-2 flex flex-wrap gap-2">
            <TabButtonModern active={activeTab === 'overview'} onClick={() => setActiveTab('overview')} label="Overview" icon={<FaChartLine />} />
            <TabButtonModern active={activeTab === 'graveyards'} onClick={() => setActiveTab('graveyards')} label="Sanctums" icon={<FaTree />} />
            <TabButtonModern active={activeTab === 'add-graveyard'} onClick={() => setActiveTab('add-graveyard')} label="New Sanctum" icon={<FaPlus />} />
            <TabButtonModern active={activeTab === 'add-graves'} onClick={() => setActiveTab('add-graves')} label="Add Plots" icon={<FaPlus />} />
            <TabButtonModern active={activeTab === 'finances'} onClick={() => setActiveTab('finances')} label="Finances" icon={<FaCoins />} />
          </div>
        </div>

        {/* Tab Content */}
        {activeTab === 'overview' && <OverviewTabModern stats={stats} graveyards={graveyards} />}
        {activeTab === 'graveyards' && <GraveyardsTabModern graveyards={graveyards} contract={contract} account={account} onRefresh={fetchAllData} />}
        {activeTab === 'add-graveyard' && <AddGraveyardTabModern contract={contract} account={account} onSuccess={fetchAllData} />}
        {activeTab === 'add-graves' && <AddGravesTabModern contract={contract} graveyards={graveyards} account={account} onSuccess={fetchAllData} />}
        {activeTab === 'finances' && (
          <FinancesTabModern
            pendingWithdrawal={pendingWithdrawal}
            totalRevenue={stats.totalRevenue}
            onWithdraw={handleWithdraw}
            loading={loading}
          />
        )}
      </div>
    </div>
  );
};

// Tab Button
const TabButtonModern = ({ active, onClick, label, icon }) => (
  <button
    onClick={onClick}
    className={`flex items-center gap-2 px-5 py-3 rounded-lg font-medium transition-all duration-200 ${
      active
        ? 'bg-primary-600 text-white shadow-md'
        : 'text-gray-600 hover:bg-gray-50'
    }`}
  >
    {icon}
    <span className="hidden sm:inline">{label}</span>
  </button>
);

// Stat Card
const StatCardModern = ({ icon, label, value, bg, iconBg, iconColor }) => {
  return (
    <div className={`${bg} rounded-xl p-6 border border-gray-200 shadow-sm`}>
      <div className="flex items-center justify-between mb-3">
        <div className={`${iconBg} ${iconColor} p-3 rounded-lg`}>
          {icon}
        </div>
      </div>
      <div className="text-2xl font-bold text-gray-900 font-serif mb-1">{value}</div>
      <div className="text-xs text-gray-500 uppercase tracking-wider font-medium">{label}</div>
    </div>
  );
};

// Overview Tab
const OverviewTabModern = ({ stats, graveyards }) => (
  <div className="space-y-6">
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
      <h2 className="text-2xl font-serif font-bold mb-6 text-gray-900">System Overview</h2>
      <div className="grid md:grid-cols-2 gap-6">
        <div className="bg-primary-50 border border-primary-200 rounded-xl p-6">
          <h3 className="font-semibold text-primary-900 mb-3 font-serif">Platform Statistics</h3>
          <ul className="text-sm text-primary-700 space-y-2">
            <li className="flex justify-between"><span>Total Sanctums:</span><strong>{stats.totalGraveyards}</strong></li>
            <li className="flex justify-between"><span>Total Plots:</span><strong>{stats.totalGraves}</strong></li>
            <li className="flex justify-between"><span>Reserved:</span><strong>{stats.reservedGraves} ({stats.totalGraves > 0 ? ((stats.reservedGraves / stats.totalGraves) * 100).toFixed(1) : 0}%)</strong></li>
            <li className="flex justify-between"><span>Available:</span><strong>{stats.availableGraves}</strong></li>
            <li className="flex justify-between"><span>Total Revenue:</span><strong>{parseFloat(ethers.formatEther(stats.totalRevenue)).toFixed(4)} ETH</strong></li>
          </ul>
        </div>
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-6">
          <h3 className="font-semibold text-amber-900 mb-3 font-serif">Quick Actions</h3>
          <p className="text-sm text-amber-700 mb-4">
            Use the tabs above to manage your sacred grounds and financial operations.
          </p>
          <div className="space-y-2 text-xs text-amber-600">
            <div>• Add new sanctums to the blockchain</div>
            <div>• Create grave plots for families</div>
            <div>• Monitor reservation status</div>
            <div>• Withdraw earned revenue</div>
          </div>
        </div>
      </div>
    </div>

    {graveyards.length > 0 && (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
        <h3 className="text-xl font-serif font-bold mb-6 text-gray-900">Recent Sanctums</h3>
        <div className="overflow-x-auto">
          <table className="w-full">
            <thead>
              <tr className="border-b border-gray-200">
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">ID</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Name</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Plots</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Reserved</th>
                <th className="text-left py-3 px-4 text-sm font-semibold text-gray-700">Status</th>
              </tr>
            </thead>
            <tbody>
              {graveyards.slice(0, 5).map((gy) => (
                <tr key={gy.id} className="border-b border-gray-100 hover:bg-gray-50">
                  <td className="py-3 px-4 font-mono text-sm">{gy.id}</td>
                  <td className="py-3 px-4 font-medium">{gy.name}</td>
                  <td className="py-3 px-4 text-sm">{gy.currentGraves}/{gy.numPlots}</td>
                  <td className="py-3 px-4 text-sm">{gy.reservedGraves}</td>
                  <td className="py-3 px-4">
                    <span className={`px-3 py-1 rounded-full text-xs font-medium ${gy.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                      {gy.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    )}
  </div>
);

// Graveyards List Tab
const GraveyardsTabModern = ({ graveyards, contract, account, onRefresh }) => {
  const [togglingStatus, setTogglingStatus] = useState(null);

  const handleToggleStatus = async (graveyardId, currentStatus) => {
    if (!contract) return;

    setTogglingStatus(graveyardId);
    try {
      const tx = await contract.setGraveyardStatus(graveyardId, !currentStatus);
      toast.info('Updating sanctum status...');
      await tx.wait();
      toast.success(`Sanctum ${!currentStatus ? 'activated' : 'deactivated'} successfully!`);
      onRefresh();
    } catch (error) {
      console.error('Error toggling status:', error);
      toast.error(error.reason || 'Failed to update status');
    } finally {
      setTogglingStatus(null);
    }
  };

  if (graveyards.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 text-center py-16 px-8">
        <FaTree className="text-6xl text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-serif font-bold text-gray-600 mb-2">No Sanctums Yet</h3>
        <p className="text-gray-500">Add your first sanctum using the "New Sanctum" tab.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8">
      <h2 className="text-2xl font-serif font-bold mb-6 text-gray-900">All Sacred Grounds</h2>
      <div className="overflow-x-auto">
        <table className="w-full">
          <thead>
            <tr className="border-b-2 border-gray-200">
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">ID</th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">Name</th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">Location</th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">Owner</th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">Capacity</th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">Reserved</th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">Status</th>
              <th className="text-left py-4 px-4 text-sm font-semibold text-gray-700">Actions</th>
            </tr>
          </thead>
          <tbody>
            {graveyards.map((gy) => (
              <tr key={gy.id} className="border-b border-gray-100 hover:bg-gray-50">
                <td className="py-4 px-4 font-mono text-sm font-medium">{gy.id}</td>
                <td className="py-4 px-4 font-medium">{gy.name}</td>
                <td className="py-4 px-4 text-sm text-gray-600">{gy.location}</td>
                <td className="py-4 px-4 text-xs font-mono text-gray-600">
                  {gy.owner.substring(0, 6)}...{gy.owner.substring(38)}
                  {gy.isOwner && <span className="ml-2 text-primary-600 font-semibold">(You)</span>}
                </td>
                <td className="py-4 px-4 text-sm">{gy.currentGraves}/{gy.numPlots}</td>
                <td className="py-4 px-4 text-sm">{gy.reservedGraves}</td>
                <td className="py-4 px-4">
                  <span className={`px-3 py-1 rounded-full text-xs font-medium ${gy.active ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'}`}>
                    {gy.active ? 'Active' : 'Inactive'}
                  </span>
                </td>
                <td className="py-4 px-4">
                  {gy.isOwner && (
                    <button
                      onClick={() => handleToggleStatus(gy.id, gy.active)}
                      disabled={togglingStatus === gy.id}
                      className={`text-xs font-medium px-3 py-1 rounded-lg transition-colors ${
                        gy.active
                          ? 'bg-red-100 text-red-700 hover:bg-red-200'
                          : 'bg-green-100 text-green-700 hover:bg-green-200'
                      }`}
                    >
                      {togglingStatus === gy.id ? '...' : (gy.active ? 'Deactivate' : 'Activate')}
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

// Add Graveyard Tab
const AddGraveyardTabModern = ({ contract, account, onSuccess }) => {
  const [formData, setFormData] = useState({
    owner: '',
    name: '',
    location: '',
    numPlots: ''
  });
  const [submitting, setSubmitting] = useState(false);
  const [useCurrentAccount, setUseCurrentAccount] = useState(true);

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contract) {
      toast.error('Contract not initialized');
      return;
    }

    const ownerAddress = useCurrentAccount ? account : formData.owner;

    if (!ethers.isAddress(ownerAddress)) {
      toast.error('Invalid owner address');
      return;
    }

    setSubmitting(true);
    try {
      const tx = await contract.addGraveyard(
        ownerAddress,
        formData.name,
        formData.location,
        parseInt(formData.numPlots)
      );

      toast.info('Transaction submitted...');
      await tx.wait();
      toast.success('Sanctum added successfully!');

      setFormData({ owner: '', name: '', location: '', numPlots: '' });
      onSuccess();
    } catch (error) {
      console.error('Error adding graveyard:', error);
      toast.error(error.reason || 'Failed to add sanctum');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-2xl mx-auto">
      <h2 className="text-2xl font-serif font-bold mb-6 text-gray-900">Add New Sacred Ground</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-3">Owner Address</label>
          <div className="flex items-center gap-3 mb-3">
            <input
              type="checkbox"
              checked={useCurrentAccount}
              onChange={(e) => setUseCurrentAccount(e.target.checked)}
              className="rounded text-primary-600 focus:ring-primary-500"
            />
            <span className="text-sm text-gray-600">Use my wallet address</span>
          </div>
          {!useCurrentAccount && (
            <input
              type="text"
              className="input-modern"
              value={formData.owner}
              onChange={(e) => setFormData({ ...formData, owner: e.target.value })}
              placeholder="0x..."
              required={!useCurrentAccount}
            />
          )}
          {useCurrentAccount && (
            <p className="text-xs text-gray-500 font-mono bg-gray-100 p-3 rounded-lg">{account}</p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Sanctum Name *</label>
          <input
            type="text"
            className="input-modern"
            value={formData.name}
            onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            placeholder="Eternal Peace Memorial Gardens"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Location *</label>
          <input
            type="text"
            className="input-modern"
            value={formData.location}
            onChange={(e) => setFormData({ ...formData, location: e.target.value })}
            placeholder="123 Memorial Drive, City, State"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Maximum Plots *</label>
          <input
            type="number"
            className="input-modern"
            value={formData.numPlots}
            onChange={(e) => setFormData({ ...formData, numPlots: e.target.value })}
            placeholder="100"
            min="1"
            required
          />
          <p className="text-xs text-gray-500 mt-2">Maximum capacity of grave plots for this sanctum</p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-modern btn-primary-modern w-full text-lg py-4 font-semibold"
        >
          {submitting ? 'Adding Sanctum...' : 'Add Sanctum to Blockchain'}
        </button>
      </form>
    </div>
  );
};

// Add Graves Tab
const AddGravesTabModern = ({ contract, graveyards, account, onSuccess }) => {
  const [formData, setFormData] = useState({
    graveyardId: '',
    price: '',
    locationHash: '',
    count: '1'
  });
  const [submitting, setSubmitting] = useState(false);

  const myGraveyards = graveyards.filter(gy => gy.isOwner && gy.active);
  const selectedGraveyard = myGraveyards.find(gy => gy.id === parseInt(formData.graveyardId));

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (!contract) {
      toast.error('Contract not initialized');
      return;
    }

    if (!formData.graveyardId) {
      toast.error('Please select a sanctum');
      return;
    }

    const count = parseInt(formData.count);
    if (selectedGraveyard && selectedGraveyard.currentGraves + count > selectedGraveyard.numPlots) {
      toast.error(`Cannot add ${count} graves. Only ${selectedGraveyard.numPlots - selectedGraveyard.currentGraves} slots available.`);
      return;
    }

    setSubmitting(true);
    try {
      const priceInWei = ethers.parseEther(formData.price);

      if (count === 1) {
        const tx = await contract.addGrave(
          parseInt(formData.graveyardId),
          priceInWei,
          formData.locationHash || 'default'
        );
        await tx.wait();
      } else {
        const prices = Array(count).fill(priceInWei);
        const hashes = Array(count).fill(formData.locationHash || 'default');

        const tx = await contract.addGravesBatch(
          parseInt(formData.graveyardId),
          prices,
          hashes
        );
        await tx.wait();
      }

      toast.success(`${count} grave plot(s) added successfully!`);
      setFormData({ graveyardId: formData.graveyardId, price: '', locationHash: '', count: '1' });
      onSuccess();
    } catch (error) {
      console.error('Error adding graves:', error);
      toast.error(error.reason || 'Failed to add grave plots');
    } finally {
      setSubmitting(false);
    }
  };

  if (myGraveyards.length === 0) {
    return (
      <div className="bg-white rounded-xl shadow-sm border border-gray-200 text-center py-16 px-8 max-w-2xl mx-auto">
        <FaTree className="text-6xl text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-serif font-bold text-gray-600 mb-2">No Sanctums Available</h3>
        <p className="text-gray-500">You need to create a sanctum first before adding grave plots.</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-2xl mx-auto">
      <h2 className="text-2xl font-serif font-bold mb-6 text-gray-900">Add Grave Plots</h2>
      <form onSubmit={handleSubmit} className="space-y-6">
        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Select Sanctum *</label>
          <select
            className="input-modern"
            value={formData.graveyardId}
            onChange={(e) => setFormData({ ...formData, graveyardId: e.target.value })}
            required
          >
            <option value="">Choose a sanctum...</option>
            {myGraveyards.map((gy) => (
              <option key={gy.id} value={gy.id}>
                {gy.name} (ID: {gy.id}) - {gy.currentGraves}/{gy.numPlots} plots used
              </option>
            ))}
          </select>
          {selectedGraveyard && (
            <p className="text-xs text-gray-500 mt-2">
              Available slots: {selectedGraveyard.numPlots - selectedGraveyard.currentGraves}
            </p>
          )}
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Price per Plot (ETH) *</label>
          <input
            type="text"
            className="input-modern"
            value={formData.price}
            onChange={(e) => setFormData({ ...formData, price: e.target.value })}
            placeholder="0.5"
            required
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Location Hash (IPFS)</label>
          <input
            type="text"
            className="input-modern"
            value={formData.locationHash}
            onChange={(e) => setFormData({ ...formData, locationHash: e.target.value })}
            placeholder="QmHash... (optional)"
          />
        </div>

        <div>
          <label className="block text-sm font-semibold text-gray-700 mb-2">Number of Plots</label>
          <input
            type="number"
            className="input-modern"
            value={formData.count}
            onChange={(e) => setFormData({ ...formData, count: e.target.value })}
            min="1"
            max={selectedGraveyard ? selectedGraveyard.numPlots - selectedGraveyard.currentGraves : 100}
          />
          <p className="text-xs text-gray-500 mt-2">Batch add multiple plots at the same price</p>
        </div>

        <button
          type="submit"
          disabled={submitting}
          className="btn-modern btn-primary-modern w-full text-lg py-4 font-semibold"
        >
          {submitting ? 'Adding Plots...' : `Add ${formData.count} Plot(s) to Blockchain`}
        </button>
      </form>
    </div>
  );
};

// Finances Tab
const FinancesTabModern = ({ pendingWithdrawal, totalRevenue, onWithdraw, loading }) => {
  const pendingAmount = parseFloat(ethers.formatEther(pendingWithdrawal));
  const totalAmount = parseFloat(ethers.formatEther(totalRevenue));
  const hasBalance = pendingAmount > 0;

  return (
    <div className="bg-white rounded-xl shadow-sm border border-gray-200 p-8 max-w-2xl mx-auto">
      <h2 className="text-2xl font-serif font-bold mb-8 text-gray-900">Financial Management</h2>

      <div className="grid gap-6 mb-8">
        <div className="bg-gradient-to-br from-primary-50 to-primary-100 border-2 border-primary-200 rounded-xl p-6">
          <p className="text-sm text-primary-700 font-semibold mb-2 uppercase tracking-wide">Total Revenue Generated</p>
          <p className="text-4xl font-bold text-primary-900 flex items-center font-serif">
            <FaEthereum className="mr-3" />
            {totalAmount.toFixed(6)} ETH
          </p>
          <p className="text-sm text-primary-600 mt-2">From all reserved plots</p>
        </div>

        <div className="bg-gradient-to-br from-accent-50 to-accent-100 border-2 border-accent-300 rounded-xl p-6">
          <p className="text-sm text-accent-700 font-semibold mb-2 uppercase tracking-wide">Available for Withdrawal</p>
          <p className="text-5xl font-bold text-accent-900 flex items-center font-serif">
            <FaEthereum className="mr-3" />
            {pendingAmount.toFixed(6)} ETH
          </p>
          {hasBalance && (
            <p className="text-sm text-accent-600 mt-2">
              ≈ ${(pendingAmount * 2000).toFixed(2)} USD (estimated)
            </p>
          )}
        </div>
      </div>

      <button
        onClick={onWithdraw}
        disabled={loading || !hasBalance}
        className={`btn-modern w-full text-lg py-4 font-semibold ${
          hasBalance
            ? 'btn-accent-modern'
            : 'bg-gray-300 text-gray-500 cursor-not-allowed'
        }`}
      >
        {loading ? (
          <span className="flex items-center justify-center gap-2">
            <div className="w-5 h-5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
            Processing Transaction...
          </span>
        ) : hasBalance ? (
          'Withdraw Funds to Wallet'
        ) : (
          'No Funds Available'
        )}
      </button>

      {!hasBalance && (
        <div className="mt-6 bg-primary-50 border border-primary-200 rounded-lg p-4">
          <p className="text-sm text-primary-700">
            Funds become available when users reserve grave plots in your sanctums. Your earnings will appear here.
          </p>
        </div>
      )}
    </div>
  );
};

export default AdminDashboardModern;
