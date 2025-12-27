import React, { createContext, useState, useEffect, useContext } from 'react';
import { fetchProducts, fetchCustomers, fetchTaxes } from '../api';

const AppContext = createContext();

export const AppProvider = ({ children }) => {
    const [products, setProducts] = useState([]);
    const [customers, setCustomers] = useState([]);
    const [taxes, setTaxes] = useState([]);
    const [loading, setLoading] = useState(true);

    const loadData = async () => {
        try {
            setLoading(true);
            const [productsRes, customersRes, taxesRes] = await Promise.all([
                fetchProducts(),
                fetchCustomers(),
                fetchTaxes(),
            ]);
            setProducts(productsRes.data);
            setCustomers(customersRes.data);
            setTaxes(taxesRes.data);
        } catch (error) {
            console.error("Failed to load initial data", error);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadData();
    }, []);

    const value = {
        products,
        customers,
        taxes,
        loading,
        refreshData: loadData, // Function to allow components to refresh data
    };

    return <AppContext.Provider value={value}>{children}</AppContext.Provider>;
};

// Custom hook to use the context easily
export const useAppContext = () => {
    return useContext(AppContext);
};
