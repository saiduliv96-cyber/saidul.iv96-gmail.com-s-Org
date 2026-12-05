import React, { useState, useRef } from 'react';
import { Customer, Order } from '../types';
import { exportBackupToLocalDrive, importBackupFromLocalFile, exportCustomersToCSV, getLastBackupDate, idbClearAllData } from '../utils/storage';
import { HardDrive, Download, Upload, FileSpreadsheet, ShieldCheck, CheckCircle2, AlertCircle, RefreshCw, FolderDown, Trash2 } from 'lucide-react';

interface LocalDriveBackupProps {
  customers: Customer[];
  orders: Order[];
  onDataRestored: (customers: Customer[], orders: Order[]) => void;
}

export const LocalDriveBackup: React.FC<LocalDriveBackupProps> = ({
  customers,
  orders,
  onDataRestored,
}) => {
  const [isExporting, setIsExporting] = useState(false);
  const [exportMessage, setExportMessage] = useState<string | null>(null);
  const [importMessage, setImportMessage] = useState<string | null>(null);
  const [isImporting, setIsImporting] = useState(false);
  const [lastBackup, setLastBackup] = useState<string | null>(getLastBackupDate());
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleExportToLocalDrive = async () => {
    setIsExporting(true);
    setExportMessage(null);
    try {
      const res = await exportBackupToLocalDrive(customers, orders);
      if (res.success) {
        setExportMessage(`সফলভাবে লোকাল ড্রাইভে সেভ করা হয়েছে: ${res.filename}`);
        setLastBackup(new Date().toISOString());
      }
    } catch (err) {
      console.error(err);
      setExportMessage('লোকাল ড্রাইভে সেভ করতে সমস্যা হয়েছে।');
    } finally {
      setIsExporting(false);
    }
  };

  const handleFileChange = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setIsImporting(true);
    setImportMessage(null);
    try {
      const data = await importBackupFromLocalFile(file);
      if (confirm(`ফাইলে ${data.customers.length} জন কাস্টমার এবং ${data.orders.length} টি অর্ডার রয়েছে। আপনি কি এই ডাটা সফটওয়্যারে রিস্টোর করতে চান?`)) {
        onDataRestored(data.customers, data.orders);
        setImportMessage(`ডাটা সফলভাবে রিস্টোর হয়েছে! মোট ${data.customers.length} কাস্টমার লোড করা হয়েছে।`);
      }
    } catch (err: unknown) {
      setImportMessage(`ভুল বা ত্রুটিপূর্ণ ফাইল: ${(err as Error).message}`);
    } finally {
      setIsImporting(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  const handleClearDatabase = async () => {
    const confirmation = window.prompt(
      'সাবধান! আপনি কি নিশ্চিতভাবে সমস্ত কাস্টমার, অর্ডার ও মাপ মুছে সম্পূর্ণ খালি খাতা করতে চান?\n\nনিশ্চিত করতে "DELETE" টাইপ করুন:'
    );
    if (confirmation === 'DELETE') {
      try {
        await idbClearAllData();
        onDataRestored([], []);
        alert('সফলভাবে সমস্ত ডাটা মুছে ডাটাবেজ খালি খাতা করা হয়েছে।');
      } catch (err) {
        console.error(err);
        alert('ডাটা মুছতে ত্রুটি হয়েছে।');
      }
    }
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      {/* Top Banner */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div className="flex items-start gap-4">
          <div className="p-3 rounded-2xl bg-blue-50 border border-blue-200 text-blue-600 shrink-0">
            <HardDrive className="w-8 h-8" />
          </div>
          <div className="space-y-1 flex-1">
            <h2 className="text-lg font-bold text-slate-900 flex items-center gap-2">
              <span>Windows 10 লোকাল ড্রাইভ স্টোরেজ ও ব্যাকআপ</span>
              <span className="px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 text-xs font-bold">
                অফলাইনে সুরক্ষিত
              </span>
            </h2>
            <p className="text-xs text-slate-600 leading-relaxed">
              আই.ভি টেইলার্স এর সকল কাস্টমার, পাঞ্জাবির মাপ এবং অর্ডারসমূহ আপনার কম্পিউটারের লোকাল হার্ডড্রাইভে সম্পূর্ণ সুরক্ষিত থাকে। ইন্টারনেট না থাকলেও সমস্ত হিসাব কাজ করবে।
            </p>
          </div>
        </div>
      </div>

      {/* Main Grid: Backup & Restore Actions */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
        {/* Card 1: Save to Local Drive */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-blue-800 font-bold text-sm">
              <FolderDown className="w-5 h-5 text-blue-600" />
              <h3>লোকাল হার্ডড্রাইভে ব্যাকআপ সেভ করুন</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              আপনার পিসির <strong className="text-slate-800">C / D ড্রাইভ</strong> বা যেকোনো নিজস্ব ফোল্ডারে সম্পূর্ণ ডাটাবেজের একটি ব্যাকআপ ফাইল (.json) সেভ করে রাখতে পারেন।
            </p>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs space-y-1 text-slate-700">
              <div className="flex justify-between">
                <span>ডাটাবেজ ইঞ্জিন:</span>
                <span className="font-bold text-emerald-700 flex items-center gap-1">
                  IndexedDB (১০,০০০+ ধারণক্ষমতা)
                </span>
              </div>
              <div className="flex justify-between">
                <span>বর্তমান কাস্টমার সংখ্যা:</span>
                <span className="font-bold text-blue-700">{customers.length} জন</span>
              </div>
              <div className="flex justify-between">
                <span>বর্তমান মোট অর্ডার:</span>
                <span className="font-bold text-blue-700">{orders.length} টি</span>
              </div>
              <div className="flex justify-between">
                <span>অফলাইন ব্রাউজার পারসিস্টেন্স:</span>
                <span className="font-bold text-emerald-600">সুরক্ষিত (Never Auto-Purge)</span>
              </div>
              {lastBackup && (
                <div className="flex justify-between pt-1 border-t border-slate-200 text-slate-500 text-[11px]">
                  <span>সর্বশেষ ব্যাকআপের তারিখ:</span>
                  <span>{new Date(lastBackup).toLocaleString('bn-BD')}</span>
                </div>
              )}
            </div>
          </div>

          <div>
            {exportMessage && (
              <div className="mb-3 p-2.5 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-emerald-600" />
                <span>{exportMessage}</span>
              </div>
            )}

            <button
              id="btn-save-local-drive"
              onClick={handleExportToLocalDrive}
              disabled={isExporting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-blue-600 hover:bg-blue-700 text-white font-bold text-sm shadow-xs transition cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>{isExporting ? 'সেভ হচ্ছে...' : 'পিসির লোকাল ড্রাইভে সেভ করুন'}</span>
            </button>
          </div>
        </div>

        {/* Card 2: Restore from Local File */}
        <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-4 shadow-xs flex flex-col justify-between">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-emerald-800 font-bold text-sm">
              <Upload className="w-5 h-5 text-emerald-600" />
              <h3>লোকাল ড্রাইভের ফাইল থেকে ডাটা লোড</h3>
            </div>
            <p className="text-xs text-slate-600 leading-relaxed">
              পূর্বে সেভ করা যেকোনো <strong className="text-slate-800">.json ব্যাকআপ ফাইল</strong> নির্বাচন করে এক ক্লিকে সম্পূর্ণ কাস্টমার ও মাপের তালিকা ফিরিয়ে আনুন।
            </p>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-200 text-xs text-slate-600 space-y-1">
              <p className="text-slate-800 font-bold">কখন কাজে লাগবে?</p>
              <p>• উইন্ডোজ নতুন করে সেটআপ দিলে বা ব্রাউজার ক্যাশ ক্লিয়ার হলে।</p>
              <p>• দোকান পরিবর্তন বা অন্য কোনো কম্পিউটারে ডাটা ট্রান্সফার করতে।</p>
            </div>
          </div>

          <div>
            {importMessage && (
              <div className="mb-3 p-2.5 rounded-lg bg-blue-50 border border-blue-200 text-blue-800 text-xs flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 shrink-0 text-blue-600" />
                <span>{importMessage}</span>
              </div>
            )}

            <input
              type="file"
              ref={fileInputRef}
              accept=".json"
              onChange={handleFileChange}
              className="hidden"
            />

            <button
              id="btn-restore-local-drive"
              onClick={() => fileInputRef.current?.click()}
              disabled={isImporting}
              className="w-full flex items-center justify-center gap-2 py-3 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-sm shadow-xs transition cursor-pointer"
            >
              <Upload className="w-4 h-4" />
              <span>{isImporting ? 'ফাইল পড়া হচ্ছে...' : 'লোকাল ড্রাইভ থেকে ফাইল বেছে নিন'}</span>
            </button>
          </div>
        </div>
      </div>

      {/* Excel Export Card */}
      <div className="bg-white rounded-2xl border border-slate-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-emerald-50 border border-emerald-200 text-emerald-700">
            <FileSpreadsheet className="w-6 h-6" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-slate-900">Excel / Spreadsheet ফরম্যাটে রপ্তানি</h4>
            <p className="text-xs text-slate-600">সকল কাস্টমারের তালিকা ও পাঞ্জাবির মাপ Excel এ দেখার জন্য CSV ফাইল ডাউনলোড করুন</p>
          </div>
        </div>

        <button
          onClick={() => exportCustomersToCSV(customers)}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white font-bold text-xs shadow-xs transition whitespace-nowrap cursor-pointer"
        >
          <Download className="w-4 h-4" />
          <span>Excel (CSV) ডাউনলোড</span>
        </button>
      </div>

      {/* Empty Slate Reset Card */}
      <div className="bg-rose-50/50 rounded-2xl border border-rose-200 p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-xs">
        <div className="flex items-center gap-3">
          <div className="p-2.5 rounded-xl bg-rose-100 text-rose-700 border border-rose-200">
            <Trash2 className="w-5 h-5" />
          </div>
          <div>
            <h4 className="text-sm font-bold text-rose-900">খালি খাতা করুন (সকল ডাটা মুছে ফ্রেশ শুরু)</h4>
            <p className="text-xs text-rose-700">IndexedDB তে সংরক্ষিত সকল টেস্ট ও ডেমো ডাটা মুছে সম্পূর্ণ নতুন শূন্য থেকে খাতা শুরু করুন</p>
          </div>
        </div>

        <button
          onClick={handleClearDatabase}
          className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-rose-600 hover:bg-rose-700 text-white font-bold text-xs shadow-xs transition whitespace-nowrap cursor-pointer"
        >
          <Trash2 className="w-4 h-4" />
          <span>খালি খাতা রিসেট</span>
        </button>
      </div>

      {/* Tailoring Shop Details Info */}
      <div className="bg-slate-50 rounded-2xl border border-slate-200 p-5 text-xs text-slate-600 space-y-2">
        <div className="flex items-center gap-2 text-slate-800 font-bold text-sm">
          <ShieldCheck className="w-4 h-4 text-blue-600" />
          <span>প্রতিষ্ঠানের ডাটা নিরাপত্তা তথ্য</span>
        </div>
        <p>
          আই.ভি টেইলার্স এর ডাটা সিস্টেম ডিভাইসের সুরক্ষিত ডেস্কটপ ও মোবাইল স্যান্ডবক্সে চলে। আপনার ড্রাইভের কোনো তথ্য বাইরে শেয়ার হয় না। নিয়মিত সপ্তাহে একবার "পিসির লোকাল ড্রাইভে সেভ করুন" বাটনে ক্লিক করে একটি ব্যাকআপ ফাইল নিজের পেনড্রাইভ বা কম্পিউটারের D ড্রাইভে রেখে দিলে আপনার ডাটা ১০০% নিরাপদ থাকবে।
        </p>
      </div>
    </div>
  );
};
