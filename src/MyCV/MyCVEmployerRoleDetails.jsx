import React, { useState } from 'react';
import '../Fonts.css'
import { Tooltip } from '@mui/material';
import { toast } from 'react-toastify';
import { GiCheckMark } from "react-icons/gi"; //Commit
import { PiArrowCounterClockwiseBold } from 'react-icons/pi'; //Discard
import { FaRegTrashAlt } from 'react-icons/fa'; //Delete
import { BsPencil } from "react-icons/bs";
import MyCVEmployerRoleDetailsCreate from './MyCVEmployerRoleDetailsCreate';
import { MdAddCircleOutline } from "react-icons/md";
import OAuth2APIClient from "../oauth2/OAuth2APIClient"
import useRecordEditPermission from '../iam/useRecordEditPermission';
import MyCVEditableText from './MyCVEditableText';

function MyCVEmployerRoleDetails({ mycvdata2, employer_id2, role_id2, role_idd, role_desc, role_name, checkForRecords, setCheckForRecords }) {
    const canEditRecords = useRecordEditPermission();
    const [isExpanded, setExpanded] = useState(false);
    const toggleAccordion = () => { setExpanded(!isExpanded); };
    const [editing, setEditing] = useState(false);
    const [roledetail_name, setRoledetail_name] = useState();
    const [roledetail_desc, setRoledetail_desc] = useState();
    const filteredEmployers = mycvdata2.filter(employer => employer.employer_id === employer_id2); //HIERDIE WERK GOED, HY RETURN SLEGS DIE EMPLOYER WAAROP JY KLIEK!
    const filteredRoles = filteredEmployers[0].employer_roles.sort((a, b) => b.role_id - a.role_id); //HIERDIE WER GOED,  HY RETURN SLEGS DIE ROLLE VIR DIE GEGEWE EMPLOYER!
    const specificRole = filteredRoles.filter((detail, key) => { return detail.role_id === role_idd });
    const filteredRoleDetails = [...specificRole[0].role_detail].sort((a, b) =>
        a.roledetail_name.localeCompare(b.roledetail_name, undefined, { numeric: true })
    );

    const handleEdit = (roledetail_id, newroledetailname, newroledetaildesc) => {
        setEditing(roledetail_id);
        setRoledetail_name(newroledetailname);
        setRoledetail_desc(newroledetaildesc);
    }

    const onEditCancel = () => {
        setEditing(false);
    }

    const onEditSave = async (roledetail_id) => {
        const RoleDetailPUT =
        {
            'roledetail_name': roledetail_name,
            'roledetail_desc': roledetail_desc,
        }

        const response = await OAuth2APIClient.put(`https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/role_detail/update/${roledetail_id}`, RoleDetailPUT)
        setCheckForRecords(!checkForRecords)
        toast.success(`Role Detail amended. ${roledetail_id} ${roledetail_name} ${roledetail_desc}`)
        onEditCancel();
    }


    const onEditDelete = async (roledetail_id) => {
        if (!window.confirm('Are you sure you want to delete this role detail?')) return;

        try {
            await OAuth2APIClient.delete(`https://besterdev-api-13a0246c9cf2.herokuapp.com/api/v1/role_detail/delete/${roledetail_id}`);
            setCheckForRecords((value) => !value);
            toast.success(`${roledetail_id} purged.`);
            onEditCancel();
        } catch (error) {
            console.error('Failed to delete role detail:', error);
            toast.error('Unable to delete this role detail.');
        }
    };

    function editableEmployerRoleDetails(roledetail_id, roledetail_name, roledetail_desc, checkForRecords, setCheckForRecords) {
        return (
            <div >
                <div style={{ display: 'flex', cursor: 'pointer' }}>
                    <div style={{ flex: '1 1 auto', minWidth: 0 }}>
                        {editing === roledetail_id ?
                            <div className="cv-edit-row">
                                <GiCheckMark style={{ color: 'var(--cv-accent)', display: 'round', margin: 'auto', fontSize: '10px' }} />
                                <input
                                    required
                                    defaultValue={roledetail_name}
                                    onChange={(e) => setRoledetail_name(e.target.value)}
                                    className="cv-edit-name" />
                                <input
                                    required
                                    defaultValue={roledetail_desc}
                                    onChange={(e) => setRoledetail_desc(e.target.value)}
                                    className="cv-edit-desc" />
                            </div>
                            :
                            <div className="mycvhover">
                                &nbsp;
                                <GiCheckMark style={{ color: 'var(--cv-accent)', display: 'round', margin: 'auto', fontSize: '10px' }} />
                                &nbsp;&nbsp;
                                {roledetail_desc}
                            </div>
                        }
                    </div>

                    <div style={{ display: 'flex', float: 'right' }}>
                        <>
                            {editing === roledetail_id ?
                                (
                                    <>&nbsp;&nbsp;
                                        <Tooltip title='Commit' placement="top-end"><button style={{ height: '20px', width: '20px', padding: 0, border: 'none', borderRadius: '3px', backgroundColor: 'white', outline: 'none', cursor: 'pointer' }} type='button' onClick={() => onEditSave(roledetail_id)}><GiCheckMark style={{ color: 'var(--cv-accent)', display: 'round', margin: 'auto', fontSize: '15px' }} /></button></Tooltip>
                                        <Tooltip title='Discard' placement="top-end"><button style={{ height: '20px', width: '20px', padding: 0, border: 'none', borderRadius: '3px', backgroundColor: 'white', outline: 'none', cursor: 'pointer' }} type='button' onClick={() => onEditCancel()}><PiArrowCounterClockwiseBold style={{ color: 'var(--cv-accent)', display: 'round', margin: 'auto', fontSize: '15px' }} /></button></Tooltip>
                                        <Tooltip title='Purge' placement="top-end"><button aria-label="Purge role detail" style={{ height: '20px', width: '20px', padding: 0, border: 'none', borderRadius: '3px', backgroundColor: 'white', outline: 'none', cursor: 'pointer' }} type='button' onClick={() => onEditDelete(roledetail_id)}>< FaRegTrashAlt style={{ color: 'var(--cv-accent)', display: 'round', margin: 'auto', fontSize: '15px' }} /></button></Tooltip>
                                    </>
                                )
                                :
                                (
                                    <Tooltip title='Edit Role Detail' placement="top-end">&nbsp;&nbsp;
                                        <button className="cv-edit-button" aria-label="Edit role detail" style={{ height: '20px', width: '20px', padding: 0, border: 'none', borderRadius: '3px', backgroundColor: 'white', cursor: 'pointer' }} type='button' onClick={() => { handleEdit(roledetail_id, roledetail_name, roledetail_desc) }}>
                                            <BsPencil style={{ display: 'round', margin: 'auto', fontSize: '15px' }} /></button>
                                    </Tooltip>
                                )
                            }
                        </>
                    </div>
                </div>
            </div>
        )
    }

    return (
        <div>
            <MyCVEditableText value={role_desc} label="Role description" canEdit={canEditRecords}
                path={`/api/v1/iam/cv/roles/${role_idd}/description`} field="role_desc"
                onSaved={() => setCheckForRecords((value) => !value)}>
                {(editButton) => (
                    <div className="cv-role-description">
                        <span className="mycvhover">{role_desc}</span>{editButton}
                    </div>
                )}
            </MyCVEditableText>

            {filteredRoleDetails.map(({ roledetail_id, roledetail_name, roledetail_desc }) => (
                <div key={roledetail_id}>
                    {editableEmployerRoleDetails(roledetail_id, roledetail_name, roledetail_desc, checkForRecords, setCheckForRecords)}
                </div>
            )
            )
            }

            {canEditRecords && <div className='Font-Verdana-Small'>
                <Tooltip title='Add' placement="top-end">
                    <button aria-label="Insert additional role detail" style={{ height: '20px', width: '20px', padding: 0, border: 'none', borderRadius: '3px', backgroundColor: 'white', outline: 'none', cursor: 'pointer' }} type='button' onClick={toggleAccordion}><MdAddCircleOutline style={{ color: '#DDDDDD', display: 'block', margin: 'auto', fontSize: '20px' }} /></button>
                    &nbsp;Insert additional Role Detail</Tooltip>
            </div>}

            {canEditRecords && isExpanded &&
                (
                    <div>
                        <MyCVEmployerRoleDetailsCreate parent_role_id1={role_idd} checkForRecords={checkForRecords} setCheckForRecords={setCheckForRecords} />
                    </div>
                )
            }
        </div>
    );
}

export default MyCVEmployerRoleDetails;