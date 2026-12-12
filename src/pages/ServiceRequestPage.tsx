import React, { useEffect, useState } from 'react';
import { ArrowLeft, CheckCircle2, Paperclip, Wrench } from 'lucide-react';
import { uploadImageToStorage } from '../services/firebase';
import { createServiceRequestOrder, updateCustomerProfile } from '../services/firestoreService';
import { OrderRecord, ServiceItem, UserProfile } from '../types';

interface ServiceRequestPageProps {
  services: ServiceItem[];
  initialService?: ServiceItem;
  userId?: string;
  userEmail?: string | null;
  userProfile: UserProfile | null;
  signingIn: boolean;
  onSignIn: () => Promise<void>;
  onBack: () => void;
  onCreated: (order: OrderRecord) => void;
  onRefreshProfile: () => Promise<void>;
}

export const ServiceRequestPage: React.FC<ServiceRequestPageProps> = ({
  services,
  initialService,
  userId,
  userEmail,
  userProfile,
  signingIn,
  onSignIn,
  onBack,
  onCreated,
  onRefreshProfile,
}) => {
  const availableServices = services.filter((s) => s.available);
  const [selectedServiceId, setSelectedServiceId] = useState(
    initialService?.id || availableServices[0]?.id || ''
  );
  const [fullName, setFullName] = useState(userProfile?.fullName || '');
  const [phone, setPhone] = useState(userProfile?.phone || '');
  const [location, setLocation] = useState(userProfile?.defaultLocation || '');
  const [workDescription, setWorkDescription] = useState('');
  const [preferredDate, setPreferredDate] = useState(
    new Date(Date.now() + 86400000).toISOString().slice(0, 10)
  );
  const [additionalRequirements, setAdditionalRequirements] = useState('');
  const [attachmentFiles, setAttachmentFiles] = useState<File[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [createdOrder, setCreatedOrder] = useState<OrderRecord | null>(null);

  useEffect(() => {
    if (initialService?.id) {
      setSelectedServiceId(initialService.id);
    } else if (!availableServices.some((s) => s.id === selectedServiceId) && availableServices[0]?.id) {
      setSelectedServiceId(availableServices[0].id);
    }
  }, [initialService, services]);

  useEffect(() => {
    if (userProfile) {
      setFullName((prev) => prev || userProfile.fullName || '');
      setPhone((prev) => prev || userProfile.phone || '');
      setLocation((prev) => prev || userProfile.defaultLocation || '');
    }
  }, [userProfile]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!userId) {
      setError('Please sign in first to submit your service request.');
      return;
    }
    const srv = availableServices.find((s) => s.id === selectedServiceId);
    if (!srv) {
      setError('Please choose a service.');
      return;
    }
    if (fullName.trim().length < 2 || phone.replace(/\D/g, '').length < 9 || location.trim().length < 2) {
      setError('Please provide your full name, valid phone number, and site location.');
      return;
    }
    if (workDescription.trim().length < 5) {
      setError('Please describe the work you need done.');
      return;
    }

    setSubmitting(true);
    try {
      const uploadedUrls: string[] = [];
      for (const file of attachmentFiles.slice(0, 3)) {
        try {
          const url = await uploadImageToStorage(file, `service_requests/${userId}`);
          uploadedUrls.push(url);
        } catch {
          // Storage bucket may require rules configuration; continue submitting request cleanly
        }
      }

      const savedLocs = Array.from(
        new Set([...(userProfile?.savedLocations || []), location.trim()])
      ).slice(0, 10);
      await updateCustomerProfile(
        userId,
        {
          fullName: fullName.trim(),
          phone: phone.trim(),
          email: userEmail || userProfile?.email,
          defaultLocation: location.trim(),
          savedLocations: savedLocs,
        },
        !userProfile
      );
      await onRefreshProfile();

      const created = await createServiceRequestOrder({
        customerId: userId,
        customerName: fullName.trim(),
        customerPhone: phone.trim(),
        customerEmail: userEmail || userProfile?.email,
        location: location.trim(),
        serviceId: srv.id,
        serviceName: srv.name,
        workDescription: workDescription.trim(),
        preferredDate,
        additionalRequirements: additionalRequirements.trim() || undefined,
        attachmentUrls: uploadedUrls.length > 0 ? uploadedUrls : undefined,
        estimatedBasePrice: srv.pricingMode !== 'quotation_only' ? srv.basePrice : undefined,
      });

      setCreatedOrder(created);
      onCreated(created);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to submit service request.');
    } finally {
      setSubmitting(false);
    }
  };

  if (createdOrder) {
    return (
      <div className="max-w-xl mx-auto rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 sm:p-8 text-center space-y-4">
        <div className="w-14 h-14 mx-auto rounded-2xl bg-emerald-100 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 flex items-center justify-center">
          <CheckCircle2 className="w-8 h-8" />
        </div>
        <h1 className="font-display text-2xl font-bold text-slate-900 dark:text-slate-100">Service Request Submitted</h1>
        <p className="text-sm text-slate-600 dark:text-slate-300">
          Reference <span className="font-mono font-bold text-slate-900 dark:text-slate-100">{createdOrder.orderRef}</span> has been logged for{' '}
          <strong>{createdOrder.serviceName}</strong>. Our engineering team will review it and prepare your quotation.
        </p>
        <button
          onClick={onBack}
          className="w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] text-white text-sm font-semibold cursor-pointer"
        >
          View My Orders & Quotations
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-2xl mx-auto space-y-5">
      <button
        onClick={onBack}
        className="inline-flex items-center gap-2 text-sm font-semibold text-slate-700 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white cursor-pointer"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Back</span>
      </button>

      <div className="rounded-3xl bg-white dark:bg-[#110B24] border border-slate-200 dark:border-slate-800 p-6 space-y-5">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-xl bg-[#F3E8FF] dark:bg-violet-950/70 text-[#7C2AE8] dark:text-violet-300 flex items-center justify-center">
            <Wrench className="w-5 h-5" />
          </div>
          <div>
            <h1 className="font-display text-xl font-bold text-slate-900 dark:text-slate-100">
              Request Service / Quotation
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Tell us about your project and our technicians will prepare a formal quotation.
            </p>
          </div>
        </div>

        {!userId && (
          <div className="rounded-2xl bg-[#F3E8FF] dark:bg-violet-950/50 border border-[#7C2AE8]/30 dark:border-violet-700/50 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <p className="text-xs text-slate-800 dark:text-slate-200 font-medium">
              Sign in with Google so you can receive your quotation and track technician scheduling.
            </p>
            <button
              type="button"
              disabled={signingIn}
              onClick={() => void onSignIn()}
              className="px-4 py-2.5 rounded-xl bg-[#080514] dark:bg-[#7C2AE8] hover:opacity-90 text-white text-xs font-semibold cursor-pointer whitespace-nowrap"
            >
              {signingIn ? 'Signing in...' : 'Sign In with Google'}
            </button>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Full Name</label>
              <input
                type="text"
                required
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Your full name"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
              />
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Telephone Number</label>
              <input
                type="tel"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="e.g. 0704430743"
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Requested Service</label>
              <select
                value={selectedServiceId}
                onChange={(e) => setSelectedServiceId(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 text-sm bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
              >
                {availableServices.map((srv) => (
                  <option key={srv.id} value={srv.id}>
                    {srv.name} ({srv.categoryName})
                  </option>
                ))}
              </select>
            </div>
            <div>
              <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
                Preferred Appointment Date
              </label>
              <input
                type="date"
                required
                value={preferredDate}
                onChange={(e) => setPreferredDate(e.target.value)}
                className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">Site Location</label>
            <input
              type="text"
              required
              value={location}
              onChange={(e) => setLocation(e.target.value)}
              placeholder="e.g. Kira, Wakiso — Near Shell Station"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Description of Work
            </label>
            <textarea
              required
              rows={3}
              value={workDescription}
              onChange={(e) => setWorkDescription(e.target.value)}
              placeholder="Describe site dimensions, equipment capacity, fault details, or installation goals..."
              className="w-full p-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Additional Requirements (Optional)
            </label>
            <input
              type="text"
              value={additionalRequirements}
              onChange={(e) => setAdditionalRequirements(e.target.value)}
              placeholder="e.g. Access hours, site contact person, standby power needs"
              className="w-full h-11 px-3 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950/80 text-slate-900 dark:text-slate-100 placeholder:text-slate-400 dark:placeholder:text-slate-500 text-sm focus:outline-none focus:ring-2 focus:ring-[#7C2AE8]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700 dark:text-slate-300 mb-1">
              Site Photos / Drawings (Optional, max 3)
            </label>
            <label className="flex items-center gap-2 px-4 py-3 rounded-xl border border-dashed border-slate-300 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/60 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-medium text-slate-700 dark:text-slate-300 cursor-pointer">
              <Paperclip className="w-4 h-4 text-[#7C2AE8] dark:text-violet-400" />
              <span>
                {attachmentFiles.length > 0
                  ? `${attachmentFiles.length} file(s) selected`
                  : 'Attach photos from device'}
              </span>
              <input
                type="file"
                accept="image/*"
                multiple
                className="hidden"
                onChange={(e) => setAttachmentFiles(Array.from(e.target.files || []).slice(0, 3))}
              />
            </label>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/50 border border-rose-200 dark:border-rose-800/60 p-3 text-xs text-rose-700 dark:text-rose-300">
              {error}
            </div>
          )}

          <button
            type="submit"
            disabled={submitting || !userId}
            data-burst="true"
            className="btn-sheen w-full py-3 rounded-xl bg-[#7C2AE8] hover:bg-[#6D28D9] disabled:bg-slate-200 dark:disabled:bg-slate-800 disabled:text-slate-500 dark:disabled:text-slate-500 text-white text-sm font-semibold cursor-pointer min-h-[48px]"
          >
            {submitting ? 'Submitting Request...' : 'Submit Service Request'}
          </button>
        </form>
      </div>
    </div>
  );
};
