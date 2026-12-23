import { useCallback, useEffect, useRef, useState } from "react";
import { Outlet } from "react-router-dom";
import toast from "react-hot-toast";
import Sidebar from "../components/Sidebar";
import Navbar from "../components/Navbar";
import DeliveryFooter from "../components/DeliveryFooter";
import {
  fetchRiderSettings,
  updateRiderDuty,
  updateRiderLocation,
} from "../api/delivery/deliveryApi";
import { getErrorMessage } from "../utils/getErrorMessage";
import "../styles/AdminLayout.css";

export default function DeliveryLayout() {
  const [expanded, setExpanded] = useState(false);
  const [riderProfile, setRiderProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [dutyBusy, setDutyBusy] = useState(false);
  const lastSentRef = useRef(0);

  const refreshProfile = useCallback(() => {
    fetchRiderSettings()
      .then((res) => setRiderProfile(res.data || null))
      .catch(() => {})
      .finally(() => setLoadingProfile(false));
  }, []);

  useEffect(() => {
    refreshProfile();
  }, [refreshProfile]);

  // Automatic live GPS broadcast while rider is On Duty (throttled to every 15s)
  useEffect(() => {
    if (!riderProfile?.onDuty) return undefined;
    if (typeof navigator === "undefined" || !navigator.geolocation) {
      return undefined;
    }

    const pushCoords = (pos) => {
      const now = Date.now();
      if (now - lastSentRef.current < 15000) return;
      lastSentRef.current = now;
      const { latitude, longitude } = pos.coords;
      updateRiderLocation(latitude, longitude)
        .then((res) => setRiderProfile(res.data || null))
        .catch(() => {});
    };

    const watchId = navigator.geolocation.watchPosition(
      pushCoords,
      () => {},
      { enableHighAccuracy: true, maximumAge: 10000, timeout: 15000 },
    );

    return () => navigator.geolocation.clearWatch(watchId);
  }, [riderProfile?.onDuty]);

  const handleToggleDuty = async () => {
    const nextDuty = !riderProfile?.onDuty;
    setDutyBusy(true);
    try {
      const res = await updateRiderDuty(nextDuty);
      setRiderProfile(res.data || null);
      toast.success(
        nextDuty
          ? "You are now On Duty! Live GPS sharing started."
          : "You are now Offline.",
      );
      if (nextDuty && navigator.geolocation) {
        navigator.geolocation.getCurrentPosition(
          (pos) => {
            lastSentRef.current = Date.now();
            updateRiderLocation(pos.coords.latitude, pos.coords.longitude)
              .then((locRes) => setRiderProfile(locRes.data || null))
              .catch(() => {});
          },
          () => {},
          { enableHighAccuracy: true, timeout: 10000 },
        );
      }
    } catch (err) {
      toast.error(getErrorMessage(err, "Unable to update duty status"));
    } finally {
      setDutyBusy(false);
    }
  };

  return (
    <div className={`admin-layout ${expanded ? "expanded" : ""}`}>
      <Sidebar expanded={expanded} setExpanded={setExpanded} />

      <div className="admin-main">
        <Navbar
          expanded={expanded}
          setExpanded={setExpanded}
          profile={riderProfile}
          loadingProfile={loadingProfile}
          onToggleDuty={handleToggleDuty}
          dutyBusy={dutyBusy}
        />

        <main className="admin-content">
          <Outlet
            context={{
              riderProfile,
              setRiderProfile,
              refreshProfile,
              onToggleDuty: handleToggleDuty,
              dutyBusy,
            }}
          />
        </main>

        <DeliveryFooter riderProfile={riderProfile} />
      </div>
    </div>
  );
}
