import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import { jwtDecode } from "jwt-decode";
import { validateField } from "./comfunc";
import { addUser, getUserByUsername, updateUser, deleteUser } from "./api";

const Dashboard = ({ setToken }) => {
  const [user, setUser] = useState(null);
  const [showAddUser, setShowAddUser] = useState(false);
  const [newUser, setNewUser] = useState({
    username: "",
    email: "",
    password: "",
    confirmPass: ""
  });
  const [error, setError] = useState({});
  const [isEditing, setIsEditing] = useState(false);
  const [editData, setEditData] = useState({ username: "", email: "" });

  const navigate = useNavigate();

  
  useEffect(() => {
    const token = localStorage.getItem("token");
    if (!token) {
      navigate("/login", { replace: true });
      return;
    }
    try {
      const decoded = jwtDecode(token);
      setUser({ username: decoded.username, email: decoded.email });
    } catch (err) {
      navigate("/login", { replace: true });
    }
  }, [navigate]);

  
  const handleLogout = () => {
    localStorage.removeItem("token");
    setToken(null); 
    navigate("/login")
  };

  
  const handleAddUser = () => setShowAddUser(true);
  const handleCancel = () => {
    setShowAddUser(false);
    setNewUser({ username: "", email: "", password: "", confirmPass: "" });
    setError({});
  };

  const handleChange = (e) => {
    const { name, value } = e.target;
    setNewUser((prev) => ({ ...prev, [name]: value }));
    const fieldError = validateField(name, value, { ...newUser, [name]: value });
    setError((prev) => ({ ...prev, ...fieldError }));
  };

  const handleSave = async () => {
    let allErrors = {};
    Object.keys(newUser).forEach((field) => {
      allErrors = { ...allErrors, ...validateField(field, newUser[field], newUser) };
    });
    setError(allErrors);

    if (Object.keys(allErrors).length === 0) {
      const existingUser = await getUserByUsername(newUser.username);
      if (existingUser) {
        alert("Username already exists");
        return;
      }
      const success = await addUser(newUser);
      if (success) {
        alert("User added successfully");
        setShowAddUser(false);
        setNewUser({ username: "", email: "", password: "", confirmPass: "" });
        setError({});
      } else {
        alert("Failed to add user");
      }
    } else {
      alert("Please fix errors before saving");
    }
  };

  
  const handleEdit = () => {
    setEditData({ username: user.username, email: user.email });
    setIsEditing(true);
  };

  const handleEditChange = (e) => {
    const { name, value } = e.target;
    setEditData((prev) => ({ ...prev, [name]: value }));
  };

  const handleUpdate = async () => {
    try {
      const data = await updateUser(user.username, editData.username, editData.email);
      if (data) {
        alert("User updated successfully");
        setUser({ username: data.user.username, email: data.user.email });
        setIsEditing(false);
      } else {
        alert("Update failed");
      }
    } catch (err) {
      alert("Update failed");
      console.log(err.message);
    }
  };

  const handleDelete = async () => {
    try {
      const data = await deleteUser(user.username);
      if (data) {
        alert("User deleted successfully");
        setUser(null);
      } else {
        alert("Delete failed");
      }
    } catch (err) {
      alert("Delete failed");
      console.log(err.message);
    }
  };

  
  if (!user) return null;

  
  const styles = (
    <style>{`
      .dashboard { max-width: 800px; margin: 40px auto; font-family: Arial, sans-serif; }
      .dashboard-header { display: flex; justify-content: space-between; align-items: flex-start; margin-bottom: 20px; }
      .dashboard-header-right { display: flex; flex-direction: column; align-items: flex-end; }
      .button-group { display: flex; flex-direction: column; gap: 8px; margin-top: 5px; }
      .logout-btn { background-color: #dc3545; }
      .logout-btn:hover { background-color: #b52a38; }
      .add-user-btn { background-color: #28a745; }
      .add-user-btn:hover { background-color: #218838; }
      .dashboard-table { width: 100%; border-collapse: collapse; margin-top: 20px; }
      .dashboard-table th, .dashboard-table td { border: 1px solid #ddd; padding: 10px; text-align: center; }
      .dashboard-table th { background-color: #f2f2f2; }
      .edit-btn, .delete-btn, .save-btn, .cancel-btn { padding: 6px 12px; border: none; border-radius: 4px; color: white; cursor: pointer; }
      .edit-btn { background-color: #007bff; margin-right: 5px; }
      .edit-btn:hover { background-color: #0056b3; }
      .delete-btn { background-color: #dc3545; }
      .delete-btn:hover { background-color: #b52a38; }
      .modal { position: fixed; top: 0; left: 0; width: 100%; height: 100%; background-color: rgba(0,0,0,0.5); display: flex; justify-content: center; align-items: center; z-index: 1000; }
      .modal-content { background: white; padding: 20px; border-radius: 8px; width: 400px; box-shadow: 0 4px 10px rgba(0,0,0,0.2); }
      .modal-table { width: 100%; margin-top: 10px; }
      .modal-table td { padding: 8px; }
      .modal-buttons { display: flex; justify-content: center; gap: 15px; margin-top: 15px; }
      .save-btn { background-color: #28a745; }
      .save-btn:hover { background-color: #218838; }
      .cancel-btn { background-color: #6c757d; }
      .cancel-btn:hover { background-color: #5a6268; }
      .error-msg { color: red; font-size: 12px; margin-top: 4px; }
    `}</style>
  );

  return (
    <div className="dashboard">
      {styles}
      <header className="dashboard-header">
        <h1>Dashboard</h1>
        <div className="dashboard-header-right">
          <span>Welcome {user.username}</span>
          <div className="button-group">
            <button className="logout-btn" onClick={handleLogout}>Logout</button>
            <button className="add-user-btn" onClick={handleAddUser}>Add User</button>
          </div>
        </div>
      </header>

      <table className="dashboard-table">
        <thead>
          <tr>
            <th>Username</th>
            <th>Email</th>
            <th>Action</th>
          </tr>
        </thead>
        <tbody>
          <tr>
            <td>{isEditing ? (
              <input type="text" name="username" value={editData.username} onChange={handleEditChange} />
            ) : user.username}</td>
            <td>{isEditing ? (
              <input type="email" name="email" value={editData.email} onChange={handleEditChange} />
            ) : user.email}</td>
            <td>
              {isEditing ? (
                <button className="save-btn" onClick={handleUpdate}>Update</button>
              ) : (
                <>
                  <button className="edit-btn" onClick={handleEdit}>Edit</button>
                  <button className="delete-btn" onClick={handleDelete}>Delete</button>
                </>
              )}
            </td>
          </tr>
        </tbody>
      </table>

      {showAddUser && (
        <div className="modal">
          <div className="modal-content">
            <h3>Add User</h3>
            <table className="modal-table">
              <tbody>
                <tr>
                  <td>Username</td>
                  <td>
                    <input type="text" name="username" value={newUser.username} onChange={handleChange} />
                    {error.username && <div className="error-msg">{error.username}</div>}
                  </td>
                </tr>
                <tr>
                  <td>Email</td>
                  <td>
                    <input type="email" name="email" value={newUser.email} onChange={handleChange} />
                    {error.email && <div className="error-msg">{error.email}</div>}
                  </td>
                </tr>
                <tr>
                  <td>Password</td>
                  <td>
                    <input type="password" name="password" value={newUser.password} onChange={handleChange} />
                    {error.password && <div className="error-msg">{error.password}</div>}
                  </td>
                </tr>
                <tr>
                  <td>Confirm Password</td>
                  <td>
                    <input type="password" name="confirmPass" value={newUser.confirmPass} onChange={handleChange} />
                    {error.confirmPass && <div className="error-msg">{error.confirmPass}</div>}
                  </td>
                </tr>
              </tbody>
            </table>
            <div className="modal-buttons">
              <button className="save-btn" onClick={handleSave}>Save</button>
              <button className="cancel-btn" onClick={handleCancel}>Cancel</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default Dashboard;
