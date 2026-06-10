import React, { useState, useEffect } from 'react';
import Header from './Header';
import CompanyDetail from './CompanyDetail';
import Clientdetail from './Clientdetail';
import ItemsTable from './ItemsTable';
import Payment from './Payment';
import axios from 'axios';

function Home() {
  const [clientName, setClientName] = useState("");
  const [invoiceNumber, setInvoiceNumber] = useState();
  const [paymentMethod, setPaymentMethod] = useState("");
  const [items, setItems] = useState([{ itemName: "", quantity: "", price: "", amount: "" }]);
  const [subtotal, setSubtotal] = useState(0);
  const [discountPercentage, setDiscountPercentage] = useState('');
  const [discount, setDiscount] = useState(0);
  const [total, setTotal] = useState(0);
  const [isPrinting, setIsPrinting] = useState(false);

  const companyDetails = {
    companyName: "Global System",
    companyAddress: "123 Company Street, City, Country",
    companyPhone: "+1234567890",
    companyEmail: "info@company.com"
  };

  const handleItemChange = (index, field, value) => {
    const updatedItems = [...items];
    updatedItems[index][field] = value;
    setItems(updatedItems);
  };

  const addItem = () => {
    setItems([...items, { itemName: "", quantity: "", price: "", amount: "" }]);
  };

  const removeItem = (index) => {
    const updatedItems = items.filter((_, i) => i !== index);
    setItems(updatedItems);
  };

  useEffect(() => {
    const calculateSubtotal = () => {
      const subtotalValue = items.reduce((acc, item) => {
        const quantity = parseFloat(item.quantity) || 0;
        const price = parseFloat(item.price) || 0;
        return acc + (quantity * price);
      }, 0);
      setSubtotal(subtotalValue);
    };
    calculateSubtotal();
  }, [items]);

  useEffect(() => {
    const discountValue = discountPercentage ? (subtotal * parseFloat(discountPercentage)) / 100 : 0;
    setDiscount(discountValue);
  }, [subtotal, discountPercentage]);

  useEffect(() => {
    setTotal(subtotal - discount);
  }, [subtotal, discount]);

  const handlePrint = () => {
    setIsPrinting(true);
    const itemsHtml = items.map(item => `
      <tr>
        <td>${item.itemName}</td>
        <td class="text-center">${item.quantity}</td>
        <td class="text-right">$${Number(item.price).toFixed(2)}</td>
        <td class="text-right">$${(Number(item.quantity) * Number(item.price)).toFixed(2)}</td>
      </tr>
    `).join('');
  
    const printWindow = window.open('', '', 'height=600,width=800');
    
    printWindow.document.write(`
      <html>
      <head>
        <title>Invoice</title>
        <style>
          table { width: 100%; border-collapse: collapse; }
          td, th { border: 1px solid black; padding: 8px; }
          th { text-align: left; }
        </style>
      </head>
      <body>
        <h1>Invoice</h1>
        <p>Invoice Number: ${invoiceNumber}</p>
        <h2>Items</h2>
        <table>
          <thead>
            <tr>
              <th>Item</th>
              <th>Quantity</th>
              <th>Price</th>
              <th>Amount</th>
            </tr>
          </thead>
          <tbody>
            ${itemsHtml}
          </tbody>
        </table>
        <h3>Subtotal: $${subtotal.toFixed(2)}</h3>
        <h3>Discount: $${discount.toFixed(2)}</h3>
        <h3>Total: $${total.toFixed(2)}</h3>
      </body>
      </html>
    `);
    printWindow.document.close();
    printWindow.focus();
    printWindow.print();
    setIsPrinting(false);
  };

  const handleSend = async () => {
    try {
      // Send client details to the backend
      const clientResponse = await axios.post('https://localhost:7007/api/Client/AddUser', {
        ClientName: clientName
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const clientID = clientResponse.data.clientID; // Get client ID from the response
      console.log('Client added:', clientResponse.data);
      setClientName('');
      
      // Send invoice details to the backend
      const invoiceResponse = await axios.post('https://localhost:7007/api/Invoice/AddInvoice', {
        PaymentMethod: paymentMethod,
        ClientID: clientID,
        SubTotal: subtotal,
        Discount: discount,
        Total: total,
        DateTime: new Date()
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      });

      const invoiceNo = invoiceResponse.data.invoiceNo; // Get invoice number from the response
      setInvoiceNumber(invoiceNo);
      console.log('Invoice added:', invoiceResponse.data);

      // Send items details to the backend
      const itemsPayload = items.map(item => ({
        ItemName: item.itemName,
        Quantity: parseInt(item.quantity, 10),
        Price: parseFloat(item.price),
        Amount: parseFloat(item.quantity) * parseFloat(item.price),
        InvoiceNo: invoiceNo // Use the generated InvoiceNo from the invoice response
      }));
      
      console.log('Items payload:', {
        InvoiceNo: invoiceNo,
        Items: itemsPayload
      });
      
      const itemsResponse = await axios.post('https://localhost:7007/api/Purchase_Item/AddPurchaseItem', {
        InvoiceNo: invoiceNo,
        Items: itemsPayload
      }, {
        headers: {
          'Content-Type': 'application/json'
        }
      });
      console.log('Items added:', itemsResponse.data);
    
      // Optionally reset state or show a success message
      setItems([{ itemName: "", quantity: "", price: "", amount: "" }]);
      setPaymentMethod("");
      setSubtotal(0);
      setDiscountPercentage("");
      setDiscount(0);
      setTotal(0);
    } catch (error) {
      console.error('Error sending data:', error);
    }
  };

  return (
    <main className="m-5 p-5 xl:max-w-4xl xl:mx-auto bg-white rounded shadow-lg">
      <div>
        <Header handlePrint={handlePrint} isPrinting={isPrinting} handleSend={handleSend} />
        <CompanyDetail
          companyName={companyDetails.companyName}
          companyAddress={companyDetails.companyAddress}
          companyPhone={companyDetails.companyPhone}
          companyEmail={companyDetails.companyEmail}
        />
        <Clientdetail
          clientName={clientName}
          invoiceNumber={invoiceNumber}
          setClientName={setClientName}
          handleSend={handleSend}
        />
        <Payment
          paymentMethod={paymentMethod}
          setPaymentMethod={setPaymentMethod}
        />
        <ItemsTable
          items={items}
          handleItemChange={handleItemChange}
          addItem={addItem}
          removeItem={removeItem}
          discountPercentage={discountPercentage}
          setDiscountPercentage={setDiscountPercentage}
        />
      </div>
    </main>
  );
}

export default Home;
