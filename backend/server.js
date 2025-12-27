require('dotenv').config(); // Load environment variables
const express = require('express');
const cors = require('cors');
const connectDB = require('./config/db');

// Import routes
const invoiceRoutes = require('./routes/invoice.routes');
const productRoutes = require('./routes/product.routes');
const customerRoutes = require('./routes/customer.routes');
const taxRoutes = require('./routes/tax.routes');
const settingsRoutes = require('./routes/settings.routes');
const reportRoutes = require('./routes/reports.routes');
const dashboardRoutes = require('./routes/dashboard.routes'); 
const quotationRoutes = require('./routes/quotation.routes');
const estimatedInvoiceRoutes = require('./routes/estimatedInvoice.routes');

const app = express();

// Connect to Database
connectDB();

// Middleware
app.use(cors());
app.use(express.json());

// Define API Routes
app.use('/api/invoices', invoiceRoutes);
app.use('/api/products', productRoutes);
app.use('/api/customers', customerRoutes);
app.use('/api/taxes', taxRoutes);
app.use('/api/settings', settingsRoutes);
app.use('/api/reports', reportRoutes);
app.use('/api/dashboard', dashboardRoutes); 
app.use('/api/quotation', quotationRoutes);
app.use('/api/estimated-invoices', estimatedInvoiceRoutes);

const PORT = process.env.PORT || 5000;

app.listen(PORT, () => console.log(`Server running on port ${PORT}`));
