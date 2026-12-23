// src/layouts/UserLayout.jsx
import { useState, useEffect, useCallback } from "react";
import Navbar from "../components/Navbar";
import UserFooter from "../components/UserFooter";
import Sidebar from "../components/Sidebar";
import DeliveryRatingModal from "../components/DeliveryRatingModal";
import StoreReviewModal from "../components/StoreReviewModal";
import PromoDiscountPopup from "../components/PromoDiscountPopup";
import { Outlet } from "react-router-dom";
import "../styles/UserLayout.css";
import ProfileSetupDialog from "../pages/ProfileSetupDialog";
import { useNavigate } from "react-router-dom";
import { getMyProfile } from "../api/user/profileApi";
import { getMyOrders } from "../api/user/orderApi";
import { fetchMyStoreReviewStatus } from "../api/storeReviewApi";
import { useLiveUpdates } from "../hooks/useLiveUpdates";

function isDismissed(orderNumber) {
  try {
    return sessionStorage.getItem(`rb_rider_rate_dismissed_${orderNumber}`) === "1";
  } catch {
    return false;
  }
}

function markDismissed(orderNumber) {
  try {
    sessionStorage.setItem(`rb_rider_rate_dismissed_${orderNumber}`, "1");
  } catch {
    // ignore
  }
}

function isStoreReviewDismissed() {
  try {
    return sessionStorage.getItem("rb_store_review_dismissed") === "1";
  } catch {
    return false;
  }
}

function markStoreReviewDismissed() {
  try {
    sessionStorage.setItem("rb_store_review_dismissed", "1");
  } catch {
    // ignore
  }
}

export default function UserLayout() {
  const [expanded, setExpanded] = useState(false);
  const [showDialog, setShowDialog] = useState(false);
  const [checked, setChecked] = useState(false);
  const [profile, setProfile] = useState(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [ratingOrder, setRatingOrder] = useState(null);
  const [showStoreReview, setShowStoreReview] = useState(false);

  const navigate = useNavigate();

  const checkPendingDeliveryRating = useCallback(async () => {
    try {
      const role = localStorage.getItem("role");
      if (role !== "CUSTOMER") return;
      const [ordersRes, storeRes] = await Promise.all([
        getMyOrders(),
        fetchMyStoreReviewStatus().catch(() => ({ data: null })),
      ]);
      const list = Array.isArray(ordersRes.data) ? ordersRes.data : [];
      const pending = list.find(
        (o) =>
          o.orderStatus === "DELIVERED" &&
          o.deliveryPartner &&
          !o.deliveryRating &&
          !isDismissed(o.orderNumber),
      );
      if (pending) {
        setRatingOrder(pending);
      } else if (
        storeRes?.data?.eligible &&
        !storeRes?.data?.hasReviewed &&
        !isStoreReviewDismissed()
      ) {
        setShowStoreReview(true);
      }
    } catch {
      // silent
    }
  }, []);
  useEffect(() => {
    const checkNewUser = async () => {
      try {
        const role = localStorage.getItem("role");

        if (role !== "CUSTOMER") {
          setChecked(true);
          return;
        }

        const res = await getMyProfile();

        const profileData = res.data; // 🔥 IMPORTANT FIX
        setProfile(profileData); // 🔥 ADD THIS
        setLoadingProfile(false);

        if (!profileData.fullName || profileData.fullName.trim() === "") {
          setShowDialog(true);
        } else {
          setShowDialog(false); // ✅ already filled → no modal
          checkPendingDeliveryRating();
        }
      } catch (err) {
        console.error("Profile fetch failed", err);
      } finally {
        setChecked(true);
      }
    };

    checkNewUser();
  }, [checkPendingDeliveryRating]);

  useLiveUpdates(["ORDER_STATUS", "ORDER_DELIVERED"], () => {
    checkPendingDeliveryRating();
  });

  useEffect(() => {
    const onRated = (e) => {
      const ratedOrderNo = e?.detail?.orderNumber;
      if (ratedOrderNo && ratingOrder?.orderNumber === ratedOrderNo) {
        setRatingOrder(null);
      }
    };
    window.addEventListener("rb:delivery-rated", onRated);
    return () => window.removeEventListener("rb:delivery-rated", onRated);
  }, [ratingOrder]);

  const handleProfileSaved = () => {
    localStorage.setItem("profileCompleted", "true"); // ✅ key line
    setShowDialog(false);
    navigate("/user/dashboard");
  };

  if (!checked) return null; // prevents flicker

  return (
    <div className="app-layout">
      <Sidebar expanded={expanded} setExpanded={setExpanded} />

      <div className={`user-main ${expanded ? "expanded" : ""}`}>
        <Navbar
          expanded={expanded}
          setExpanded={setExpanded}
          profile={profile}
          loadingProfile={loadingProfile}
        />
        <main className="main-content">
          <Outlet context={{ profile }} />
        </main>
        <UserFooter />
        {/* 🔥 Mandatory Dialog */}
        <ProfileSetupDialog open={showDialog} onSuccess={handleProfileSaved} />
        {/* Automatic Delivery Partner Rating Popup */}
        {!showDialog && ratingOrder && (
          <DeliveryRatingModal
            order={ratingOrder}
            onRated={() => {
              setRatingOrder(null);
              checkPendingDeliveryRating();
            }}
            onClose={() => {
              if (ratingOrder?.orderNumber) {
                markDismissed(ratingOrder.orderNumber);
              }
              setRatingOrder(null);
              checkPendingDeliveryRating();
            }}
          />
        )}
        {/* Automatic RAJBHOG Brand Rating Popup (once per customer after 1st delivery) */}
        {!showDialog && !ratingOrder && showStoreReview && (
          <StoreReviewModal
            onSubmitted={() => setShowStoreReview(false)}
            onClose={() => {
              markStoreReviewDismissed();
              setShowStoreReview(false);
            }}
          />
        )}
        {/* Targeted Real-Time Discount Popup (New, Returning, Premium, All Users) */}
        {!showDialog && !ratingOrder && !showStoreReview && (
          <PromoDiscountPopup mode="customer" />
        )}
      </div>
    </div>
  );
}
