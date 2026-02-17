import { useEffect, useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { motion } from "framer-motion";
import * as XLSX from "xlsx";
import { BrowserMultiFormatReader } from "@zxing/browser";

function registerServiceWorker() {
  if ("serviceWorker" in navigator) {
    window.addEventListener("load", () => {
      navigator.serviceWorker.register("/sw.js");
    });
  }
}

export default function App() {
  const [items, setItems] = useState([]);
  const [history, setHistory] = useState([]);
  const [code, setCode] = useState("");
  const [qty, setQty] = useState("");
  const [search, setSearch] = useState("");
  const [scanning, setScanning] = useState(false);

  useEffect(() => {
    registerServiceWorker();
    const saved = localStorage.getItem("estoque");
    const savedHistory = localStorage.getItem("historico");
    if (saved) setItems(JSON.parse(saved));
    if (savedHistory) setHistory(JSON.parse(savedHistory));
  }, []);

  useEffect(() => {
    localStorage.setItem("estoque", JSON.stringify(items));
  }, [items]);

  useEffect(() => {
    localStorage.setItem("historico", JSON.stringify(history));
  }, [history]);

  const startScan = async () => {
    setScanning(true);
    const reader = new BrowserMultiFormatReader();
    try {
      const result = await reader.decodeOnceFromVideoDevice(undefined, "video");
      setCode(result.text);
      setScanning(false);
      reader.reset();
    } catch (err) {
      console.error(err);
      setScanning(false);
    }
  };

  const registrarHistorico = (tipo, codigo, quantidade) => {
    setHistory([
      { id: Date.now(), tipo, code: codigo, qty: quantidade, data: new Date().toLocaleString() },
      ...history,
    ]);
  };

  const entradaProduto = () => {
    if (!code || !qty) return;
    const q = Number(qty);
    const idx = items.findIndex((i) => i.code === code);
    if (idx >= 0) {
      const updated = [...items];
      updated[idx].qty += q;
      setItems(updated);
    } else {
      setItems([...items, { id: Date.now(), code, qty: q }]);
    }
    registrarHistorico("Entrada", code, q);
    setCode("");
    setQty("");
  };

  const saidaProduto = () => {
    if (!code || !qty) return;
    const q = Number(qty);
    const idx = items.findIndex((i) => i.code === code);
    if (idx >= 0) {
      const updated = [...items];
      updated[idx].qty = Math.max(0, updated[idx].qty - q);
      setItems(updated);
      registrarHistorico("Saída", code, q);
    }
    setCode("");
    setQty("");
  };

  const exportExcel = () => {
    const entrada = history.filter((h) => h.tipo === "Entrada");
    const saida = history.filter((h) => h.tipo === "Saída");

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(items), "Estoque");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(entrada), "Entradas");
    XLSX.utils.book_append_sheet(wb, XLSX.utils.json_to_sheet(saida), "Saídas");
    XLSX.writeFile(wb, "relatorio_completo.xlsx");
  };

  const filtered = items.filter((item) =>
    item.code.toLowerCase().includes(search.toLowerCase())
  );

  return (
    <div className="min-h-screen bg-gray-100 p-4 sm:p-6">
      <motion.h1
        initial={{ opacity: 0, y: -20 }}
        animate={{ opacity: 1, y: 0 }}
        className="text-2xl sm:text-3xl font-bold mb-4 sm:mb-6"
      >
        Controle de Estoque
      </motion.h1>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        <Card className="rounded-2xl shadow-lg">
          <CardContent className="p-4 space-y-3">
            <h2 className="text-lg sm:text-xl font-semibold">Movimentação</h2>
            <Input placeholder="Código de barras" value={code} onChange={(e) => setCode(e.target.value)} />
            <Input placeholder="Quantidade" type="number" value={qty} onChange={(e) => setQty(e.target.value)} />
            <div className="flex gap-2 flex-wrap">
              <Button onClick={entradaProduto}>Entrada</Button>
              <Button variant="destructive" onClick={saidaProduto}>Saída</Button>
              <Button variant="outline" onClick={startScan}>Escanear</Button>
              <Button variant="secondary" onClick={exportExcel}>Exportar Excel</Button>
            </div>
            {scanning && <video id="video" className="w-full rounded-xl border" />}
          </CardContent>
        </Card>

        <Card className="rounded-2xl shadow-lg">
          <CardContent className="p-4 space-y-3">
            <h2 className="text-lg sm:text-xl font-semibold">Buscar</h2>
            <Input placeholder="Pesquisar código..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </CardContent>
        </Card>
      </div>

      <Card className="rounded-2xl shadow-lg mt-4 sm:mt-6">
        <CardContent className="p-4 overflow-x-auto">
          <h2 className="text-lg sm:text-xl font-semibold mb-3">Estoque Atual</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Código</TableHead>
                <TableHead>Quantidade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filtered.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>{item.code}</TableCell>
                  <TableCell>{item.qty}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      <Card className="rounded-2xl shadow-lg mt-4">
        <CardContent className="p-4 overflow-x-auto">
          <h2 className="text-lg sm:text-xl font-semibold mb-3">Histórico</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Data</TableHead>
                <TableHead>Tipo</TableHead>
                <TableHead>Código</TableHead>
                <TableHead>Quantidade</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {history.map((h) => (
                <TableRow key={h.id}>
                  <TableCell>{h.data}</TableCell>
                  <TableCell>{h.tipo}</TableCell>
                  <TableCell>{h.code}</TableCell>
                  <TableCell>{h.qty}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </CardContent>
      </Card>
    </div>
  );
}

// npm install @zxing/browser
