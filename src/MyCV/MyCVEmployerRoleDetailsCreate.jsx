import React, { useContext, useState } from "react";
import OAuth2APIClient from "../oauth2/OAuth2APIClient"
import "../Fonts.css";
import { toast } from 'react-toastify';

export default function MyCVEmployerRoleDetailsCreate(props) {
  const current = new Date();
  const [roledetaildesc, setRoledetaildesc] = useState("");
  const [roledetailname, setRoledetailname] = useState("");

  const handleSubmit = async (event) => {
    event.preventDefault();
    var RoleDetailPost =
    {
      roledetail_desc: roledetaildesc,
      roledetail_name: roledetailname,
      fk_role_id: props.parent_role_id1,
      parent_role_id: props.parent_role_id1,
    };

      const response = await OAuth2APIClient.post(`https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/role_detail/create`, RoleDetailPost);
      if (response.status === 200) {
        props.setCheckForRecords(!props.checkForRecords);
        toast.success(`Role Detail added.`)
      }
      else { toast.error(`oops! Something went wrong in TaskRecordCreate`); }
  };

  return (
    <>
      <form onSubmit={handleSubmit}>
        &nbsp;
        <input
          className="cv-role-detail-create-name"
          required
          defaultValue={props.parent_role_id1}
          onChange={(e) => setRoledetailname(e.target.value)}
          style={{ fontFamily: 'Segoe UI', fontSize: 'Large', height: '27.5px', border: '1.25px solid var(--cv-accent)', borderRadius: '4px', padding: 0, paddingLeft: '7px' }} />

        &nbsp;

        <input
          className="cv-role-detail-create-desc"
          required
          defaultValue={props.parent_role_id1}
          onChange={(e) => setRoledetaildesc(e.target.value)}
          style={{ fontFamily: 'Segoe UI', fontSize: 'Large', height: '27.5px', border: '1.25px solid var(--cv-accent)', borderRadius: '4px', padding: 0, paddingLeft: '7px' }} />
          
        &nbsp;
        
        <button
          className="Font-Verdana-Small-Postgres cv-role-detail-add"
          type="submit"
          style={{ height: '25.5px', borderRadius: '8px', cursor: 'pointer' }}
        > Add 
        </button>
      </form>
      <div>&nbsp;</div>
    </>
  );
}