import { VscCopy } from "react-icons/vsc";
import { FiEye, FiEyeOff } from "react-icons/fi";
import { toast } from 'react-toastify';
import { useEffect, useRef, useState } from 'react';
import axios from 'axios';
import useRecordEditPermission from '../iam/useRecordEditPermission';

function BearerToken() {
  const canEditRecords = useRecordEditPermission();
  const auth0Requests = useRef(new Set());
  const [vendorToken, setVendorToken] = useState(null);
  const [auth0Token, setAuth0Token] = useState(null);
  const [decodedVendor, setDecodedVendor] = useState(null);
  const [decodedAuth0, setDecodedAuth0] = useState(null);
  const [showDecodedVendor, setShowDecodedVendor] = useState(false);
  const [showDecodedAuth0, setShowDecodedAuth0] = useState(false);

  useEffect(() => {
    const requests = auth0Requests.current;
    if (!canEditRecords) {
      setAuth0Token(null);
      setDecodedAuth0(null);
      setShowDecodedAuth0(false);
    }

    return () => {
      requests.forEach((request) => request.abort());
      requests.clear();
    };
  }, [canEditRecords]);

  const handleVendorClick = async () => {
    try {
      const username = 'admin';
      const password = 'password';
      const credentials = btoa(`${username}:${password}`);

      const response = await axios.get('https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/auth/token',
        {
          headers: { Authorization: `Basic ${credentials}`, },
        }
      );

      setVendorToken(response.data);
      console.log('Local Vendor BearerToken:', response.data);
    } catch (error) {
      console.error('Local Vendor BearerToken error:', error);
    }
  };

  const handleAuth0Click = async () => {
    const controller = new AbortController();
    auth0Requests.current.add(controller);
    try {
      const response = await axios.get('https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/auth0/token', {
        signal: controller.signal,
      });

      if (!controller.signal.aborted) {
        setAuth0Token({ BearerToken: response.data.access_token });
      }
    } catch (error) {
      if (!controller.signal.aborted) {
        console.error('Auth0 Token error:', error);
      }
    } finally {
      auth0Requests.current.delete(controller);
    }
  };

  const copyToClipboard = (tokenObj) => {
    const token = tokenObj?.BearerToken;
    if (!token) {
      toast.error("No token to copy");
      return;
    }

    navigator.clipboard.writeText(token).then(() => {
      toast.success("Bearer Token copied");
    });
  };

  const decodeJWT = (token) => {
    try {
      if (!token) {
        toast.error("No token to decode");
        return null;
      }

      const parts = token.split('.');
      if (parts.length !== 3) {
        toast.error("Invalid JWT token format");
        return null;
      }

      const decoded = {
        header: JSON.parse(atob(parts[0])),
        payload: JSON.parse(atob(parts[1])),
        signature: parts[2],
      };

      return decoded;
    } catch (error) {
      console.error('Decode error:', error);
      toast.error("Failed to decode token");
      return null;
    }
  };

  const formatPayload = (payload) => {
    const formatted = { ...payload };
    ["iat", "exp", "nbf"].forEach((claim) => {
      if (typeof formatted[claim] === "number") {
        formatted[claim] = new Date(formatted[claim] * 1000).toLocaleString("en-IE", {
          dateStyle: "medium",
          timeStyle: "medium",
        });
      }
    });
    return formatted;
  };

  const handleDecodeVendor = () => {
    if (!vendorToken?.BearerToken) {
      toast.error("No vendor token available");
      return;
    }
    const decoded = decodeJWT(vendorToken.BearerToken);
    if (decoded) {
      setDecodedVendor(decoded);
      setShowDecodedVendor(true);
    }
  };

  const handleDecodeAuth0 = () => {
    if (!auth0Token?.BearerToken) {
      toast.error("No Auth0 token available");
      return;
    }
    const decoded = decodeJWT(auth0Token.BearerToken);
    if (decoded) {
      setDecodedAuth0(decoded);
      setShowDecodedAuth0(true);
    }
  };

  const boxStyle = {
    marginLeft: "10px",
    marginRight: "10px",
    display: "inline-block",
    borderRadius: "6px",
    padding: "4px 8px",
    backgroundColor: "#FFFFFF",
    fontFamily: "Segoe UI",
    fontSize: "12pt",
    color: "#336791",
    whiteSpace: "normal",
    overflowWrap: "break-word",
    boxSizing: "border-box",
    cursor: "pointer",
    marginBottom: "6px"
  };


  const tokenStyle = {
    fontFamily: "Segoe UI",
    fontSize: "8pt",
    color: "var(--home-accent, #D5441C)",
    fontStyle: "italic",
    marginLeft: "4px",
    maxWidth: "100%",
    wordBreak: "break-all",
    whiteSpace: "normal"
  };

  return (
    <div>

      {/* Vendor Token */}
      <div onClick={handleVendorClick} style={boxStyle}>
        GET Bearer JWT from local Vendor:
        <VscCopy
          className="bearer-token-copy-icon"
          onClick={(e) => {
            e.stopPropagation();
            copyToClipboard(vendorToken);
          }}
          size={18}
          style={{ color: '#4D4D4D', cursor: 'pointer', marginLeft: "4px" }}
        />
                <button
          onClick={(e) => {
            e.stopPropagation();
            handleDecodeVendor();
          }}
          style={{
            marginLeft: "8px",
            padding: "4px 8px",
            border: "1px solid #336791",
            borderRadius: "4px",
            backgroundColor: "#FFFFFF",
            color: "#336791",
            cursor: "pointer",
            fontSize: "11px",
            fontWeight: "500",
          }}
        >
          Decode
        </button>

        <span style={tokenStyle}>{vendorToken?.BearerToken}</span>
      </div>

            {/* Vendor Token Decoded Display */}
      {showDecodedVendor && decodedVendor && (
        <div style={{ marginLeft: "10px", marginRight: "10px", marginBottom: "12px", padding: "12px", borderRadius: "6px", backgroundColor: "#f5f5f5", border: "1px solid #ddd" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <strong style={{ color: "#333", fontSize: "12px" }}>Decoded Vendor Token</strong>
            <button
              onClick={() => setShowDecodedVendor(false)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#666" }}
            >
              {showDecodedVendor ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>
          <div style={{ fontSize: "11px", fontFamily: "monospace", whiteSpace: "pre-wrap", wordBreak: "break-word", color: "#333", maxHeight: "300px", overflowY: "auto", backgroundColor: "#fff", padding: "8px", borderRadius: "4px", border: "1px solid #ddd" }}>
            <strong>Header:</strong>
            {JSON.stringify(decodedVendor.header, null, 2)}
            {"\n\n"}<strong>Payload:</strong>
            {JSON.stringify(formatPayload(decodedVendor.payload), null, 2)}
            {"\n\n"}<strong>Signature:</strong>
            {decodedVendor.signature}
          </div>
        </div>
      )}

      {/* Auth0 Token */}
      {canEditRecords && <>
      <div onClick={handleAuth0Click} style={boxStyle}>
        GET Bearer JWT from Auth0:
        <VscCopy
          className="bearer-token-copy-icon"
          onClick={(e) => {
            e.stopPropagation();
            copyToClipboard(auth0Token);
          }}
          size={18}
          style={{ color: '#4D4D4D', cursor: 'pointer', marginLeft: "4px" }}
        />
                <button
          onClick={(e) => {
            e.stopPropagation();
            handleDecodeAuth0();
          }}
          style={{
            marginLeft: "8px",
            padding: "4px 8px",
            border: "1px solid #336791",
            borderRadius: "4px",
            backgroundColor: "#FFFFFF",
            color: "#336791",
            cursor: "pointer",
            fontSize: "11px",
            fontWeight: "500",
          }}
        >
          Decode
        </button>
        <span style={tokenStyle}>{auth0Token?.BearerToken}</span>
      </div>
            {/* Auth0 Token Decoded Display */}
      {showDecodedAuth0 && decodedAuth0 && (
        <div style={{ marginLeft: "10px", marginRight: "10px", marginBottom: "12px", padding: "12px", borderRadius: "6px", backgroundColor: "#f5f5f5", border: "1px solid #ddd" }}>
          <div style={{ display: "flex", justifyContent: "space-between", alignItems: "center", marginBottom: "8px" }}>
            <strong style={{ color: "#333", fontSize: "12px" }}>Decoded Auth0 Token</strong>
            <button
              onClick={() => setShowDecodedAuth0(false)}
              style={{ background: "none", border: "none", cursor: "pointer", color: "#666" }}
            >
              {showDecodedAuth0 ? <FiEyeOff size={16} /> : <FiEye size={16} />}
            </button>
          </div>
          <div style={{ fontSize: "11px", fontFamily: "monospace", whiteSpace: "pre-wrap", wordBreak: "break-word", color: "#333", maxHeight: "300px", overflowY: "auto", backgroundColor: "#fff", padding: "8px", borderRadius: "4px", border: "1px solid #ddd" }}>
            <strong>Header:</strong>
            {JSON.stringify(decodedAuth0.header, null, 2)}
            {"\n\n"}<strong>Payload:</strong>
            {JSON.stringify(formatPayload(decodedAuth0.payload), null, 2)}
            {"\n\n"}<strong>Signature:</strong>
            {decodedAuth0.signature}
          </div>
        </div>
      )}
      </>}
    </div>
  );
}

export default BearerToken;