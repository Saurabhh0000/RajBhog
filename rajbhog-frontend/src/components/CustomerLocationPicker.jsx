import { useCallback, useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { useNavigate } from "react-router-dom";
import toast from "react-hot-toast";
import {
  CheckCircle2,
  ChevronDown,
  LocateFixed,
  MapPin,
  Navigation,
  Sparkles,
  Store,
  X,
} from "lucide-react";
import {
  getMyAddresses,
  makeDefaultAddress,
  saveLiveLocationAddress,
} from "../api/user/addressApi";
import { getErrorMessage } from "../utils/getErrorMessage";

async function reverseGeocode(lat, lon) {
  const controller = typeof AbortController !== "undefined" ? new AbortController() : null;
  const timer = controller ? setTimeout(() => controller.abort(), 8000) : null;
  try {
    const res = await fetch(
      `https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${encodeURIComponent(lat)}&lon=${encodeURIComponent(lon)}&addressdetails=1`,
      {
        headers: { Accept: "application/json" },
        ...(controller ? { signal: controller.signal } : {}),
      }
    );
    if (!res.ok) return null;
    const data = await res.json();
    const addr = data?.address || {};
    const parts = [
      addr.house_number,
      addr.road || addr.neighbourhood || addr.suburb,
      addr.village || addr.town || addr.hamlet,
    ].filter(Boolean);
    return {
      addressLine1: parts.join(", ") || data?.display_name?.split(",").slice(0, 2).join(", ") || "",
      addressLine2: addr.suburb || addr.county || "",
      city: addr.city || addr.town || addr.village || addr.state_district || "Nokha",
      state: addr.state || "Bihar",
      pincode: String(addr.postcode || "").replace(/\D/g, "").slice(0, 6),
    };
  } catch {
    return null;
  } finally {
    if (timer) clearTimeout(timer);
  }
}

export default function CustomerLocationPicker() {
  const navigate = useNavigate();
  const [addresses, setAddresses] = useState([]);
  const [loadingList, setLoadingList] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [detecting, setDetecting] = useState(false);
  const [outOfZone, setOutOfZone] = useState(null);

  const loadAddresses = useCallback(async () => {
    try {
      setLoadingList(true);
      const res = await getMyAddresses();
      const list = Array.isArray(res?.data) ? res.data : [];
      setAddresses(list);

      // Prompt once per session if customer has no saved address yet
      if (list.length === 0) {
        try {
          if (!sessionStorage.getItem("rb_loc_prompted")) {
            sessionStorage.setItem("rb_loc_prompted", "1");
            setModalOpen(true);
          }
        } catch {
          // ignore
        }
      }
    } catch {
      // ignore silent navbar fetch failure
    } finally {
      setLoadingList(false);
    }
  }, []);

  useEffect(() => {
    loadAddresses();
  }, [loadAddresses]);

  const defaultAddr =
    addresses.find((a) => a.isDefault) || addresses[0] || null;

  const pillLabel = loadingList
    ? "Locating…"
    : defaultAddr
      ? `${defaultAddr.city}${defaultAddr.pincode ? `, ${defaultAddr.pincode}` : ""}`
      : "Set Live Location";

  const handleUseLiveLocation = () => {
    if (!navigator.geolocation) {
      toast.error("Live location is not supported on this browser.");
      return;
    }
    setOutOfZone(null);
    setDetecting(true);

    navigator.geolocation.getCurrentPosition(
      async (pos) => {
        try {
          const latitude = pos.coords.latitude;
          const longitude = pos.coords.longitude;
          const geo = await reverseGeocode(latitude, longitude);
          const res = await saveLiveLocationAddress({
            latitude,
            longitude,
            addressLine1: geo?.addressLine1 || "",
            addressLine2: geo?.addressLine2 || "",
            city: geo?.city || "",
            state: geo?.state || "",
            pincode: geo?.pincode || "",
          });

          const payload = res?.data || {};
          if (payload.deliverable === false) {
            setOutOfZone({
              distanceKm: payload.distanceKm,
              radiusKm: payload.radiusKm || 10,
              title: payload.title || "We're Expanding Soon!",
              message:
                payload.message ||
                "You are outside our 10 km delivery zone. Soon we will be available in your area!",
            });
            return;
          }

          toast.success(
            payload.message || "Live location saved as your default address!"
          );
          await loadAddresses();
          setModalOpen(false);
        } catch (err) {
          toast.error(
            getErrorMessage(err, "Could not save your live location.")
          );
        } finally {
          setDetecting(false);
        }
      },
      (geoErr) => {
        setDetecting(false);
        if (geoErr?.code === 1) {
          toast.error(
            "Location permission denied. Please allow location access in browser settings."
          );
        } else {
          toast.error("Unable to fetch GPS location. Please try again.");
        }
      },
      { enableHighAccuracy: true, timeout: 12000, maximumAge: 0 }
    );
  };

  const handleSelectSaved = async (id) => {
    try {
      await makeDefaultAddress(id);
      toast.success("Delivery address updated!");
      await loadAddresses();
      setOutOfZone(null);
      setModalOpen(false);
    } catch (err) {
      toast.error(getErrorMessage(err, "Failed to update default address."));
    }
  };

  return (
    <>
      <button
        type="button"
        className="rb-loc-pill"
        onClick={() => {
          setOutOfZone(null);
          setModalOpen(true);
        }}
        title={
          defaultAddr
            ? `Delivering to: ${defaultAddr.addressLine1}, ${defaultAddr.city} - ${defaultAddr.pincode}`
            : "Set your live delivery location"
        }
      >
        <span className="rb-loc-ico" aria-hidden="true">
          <MapPin size={14} />
        </span>
        <span className="rb-loc-text">
          <span className="rb-loc-kicker">Deliver to</span>
          <strong className="rb-loc-val">{pillLabel}</strong>
        </span>
        <ChevronDown size={13} className="rb-loc-caret" aria-hidden="true" />
      </button>

      {modalOpen &&
        createPortal(
          <div
            className="rb-loc-overlay"
            role="dialog"
            aria-modal="true"
            aria-label="Choose Delivery Location"
            onClick={() => !detecting && setModalOpen(false)}
          >
            <div
              className="rb-loc-modal"
              onClick={(e) => e.stopPropagation()}
            >
              <header className="rb-loc-head">
                <div className="rb-loc-head-left">
                  <span className="rb-loc-head-ico" aria-hidden="true">
                    <MapPin size={18} />
                  </span>
                  <div>
                    <h3>Delivery Location</h3>
                    <p>Check 10 km instant delivery availability</p>
                  </div>
                </div>
                <button
                  type="button"
                  className="rb-loc-close"
                  onClick={() => setModalOpen(false)}
                  aria-label="Close location modal"
                >
                  <X size={17} />
                </button>
              </header>

              <div className="rb-loc-body">
                {/* Live GPS Button */}
                <button
                  type="button"
                  className="rb-loc-gps-btn"
                  onClick={handleUseLiveLocation}
                  disabled={detecting}
                >
                  <LocateFixed size={17} />
                  <span>
                    {detecting
                      ? "Detecting live GPS location…"
                      : "Use My Live Location & Save Address"}
                  </span>
                </button>

                {/* Out of 10km radius beautiful notice */}
                {outOfZone && (
                  <div className="rb-loc-ooc" role="status">
                    <div className="rb-loc-ooc-badge">
                      <Sparkles size={12} />
                      <span>Coming Soon to Your Area</span>
                    </div>
                    <h4>{outOfZone.title}</h4>
                    <p>{outOfZone.message}</p>
                    <div className="rb-loc-ooc-meta">
                      <span>
                        <Navigation size={13} />
                        <strong>{outOfZone.distanceKm} km</strong> from store
                      </span>
                      <span>
                        <Store size={13} />
                        Current radius: <strong>{outOfZone.radiusKm} km</strong>
                      </span>
                    </div>
                  </div>
                )}

                {/* Saved Addresses */}
                {addresses.length > 0 && (
                  <div className="rb-loc-saved">
                    <span className="rb-loc-saved-title">Saved Addresses</span>
                    <div className="rb-loc-saved-list">
                      {addresses.map((addr) => (
                        <button
                          key={addr.id}
                          type="button"
                          className={`rb-loc-addr-item ${
                            addr.isDefault ? "is-default" : ""
                          }`}
                          onClick={() => handleSelectSaved(addr.id)}
                        >
                          <div className="rb-loc-addr-main">
                            <strong>
                              {addr.addressLine1}
                              {addr.isDefault && (
                                <span className="rb-loc-default-tag">
                                  <CheckCircle2 size={11} /> Default
                                </span>
                              )}
                            </strong>
                            <span>
                              {addr.city}, {addr.state} — {addr.pincode}
                            </span>
                          </div>
                        </button>
                      ))}
                    </div>
                  </div>
                )}

                <div className="rb-loc-footer">
                  <button
                    type="button"
                    className="rb-loc-manage-btn"
                    onClick={() => {
                      setModalOpen(false);
                      navigate("/user/settings");
                    }}
                  >
                    Manage Addresses in Settings →
                  </button>
                </div>
              </div>
            </div>
          </div>,
          document.body
        )}
    </>
  );
}
