import React, { useState, useEffect, useRef } from "react";
import { theme } from "../styles/theme";
import { FaCalendarAlt } from "react-icons/fa";

export const CustomDatePicker = ({ value, onChange, className, triggerClassName, placeholder }) => {
  const [isOpen, setIsOpen] = useState(false);
  const [openDirection, setOpenDirection] = useState('down');
  const [alignRight, setAlignRight] = useState(false);
  const dropdownRef = useRef(null);

  useEffect(() => {
    if (isOpen && dropdownRef.current) {
      const rect = dropdownRef.current.getBoundingClientRect();
      const spaceBelow = window.innerHeight - rect.bottom;
      const spaceRight = window.innerWidth - rect.left;
      
      if (spaceBelow < 320) {
        setOpenDirection('up');
      } else {
        setOpenDirection('down');
      }
      
      if (spaceRight < 260) {
        setAlignRight(true);
      } else {
        setAlignRight(false);
      }
    }
  }, [isOpen]);

  useEffect(() => {
    const handleClickOutside = (event) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target)) {
        setIsOpen(false);
      }
    };
    if (isOpen) {
      document.addEventListener("mousedown", handleClickOutside);
    }
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, [isOpen]);

  const currentDate = value ? new Date(value) : new Date();
  const [viewDate, setViewDate] = useState(currentDate);

  const daysInMonth = new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 0).getDate();
  const firstDay = new Date(viewDate.getFullYear(), viewDate.getMonth(), 1).getDay();

  const days = [];
  for (let i = 0; i < firstDay; i++) days.push(null);
  for (let i = 1; i <= daysInMonth; i++) days.push(i);

  const handleSelect = (day) => {
    const newDate = new Date(viewDate.getFullYear(), viewDate.getMonth(), day);
    const yyyy = newDate.getFullYear();
    const mm = String(newDate.getMonth() + 1).padStart(2, '0');
    const dd = String(newDate.getDate()).padStart(2, '0');
    onChange(`${yyyy}-${mm}-${dd}`);
    setIsOpen(false);
  };

  const nextMonth = (e) => { e.stopPropagation(); setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() + 1, 1)); };
  const prevMonth = (e) => { e.stopPropagation(); setViewDate(new Date(viewDate.getFullYear(), viewDate.getMonth() - 1, 1)); };

  const handleInputChange = (e) => {
    const val = e.target.value;
    onChange(val);
    if (val) {
      const date = new Date(val);
      if (!isNaN(date.getTime())) {
        setViewDate(date);
      }
    }
  };

  return (
    <div className={`relative ${className || 'w-full'}`} ref={dropdownRef}>
      <div 
        onClick={() => setIsOpen(!isOpen)}
        className={triggerClassName || `${theme.formInputGray} pl-9 cursor-text flex items-center`}
      >
        <FaCalendarAlt className={`w-3.5 h-3.5 shrink-0 text-gray-400 cursor-pointer ${triggerClassName ? 'mr-2' : 'absolute left-3 pointer-events-none'}`} />
        <input 
          type="date"
          value={value || ''}
          onChange={handleInputChange}
          onClick={(e) => { e.stopPropagation(); setIsOpen(true); }}
          className="whitespace-nowrap text-[14px] bg-transparent outline-none w-full hide-calendar-icon"
        />
      </div>
      
      {isOpen && (
        <div className={`absolute ${openDirection === 'up' ? 'bottom-[calc(100%+0.5rem)]' : 'top-[calc(100%+0.5rem)]'} ${alignRight ? 'right-0' : 'left-0'} z-50 bg-white p-3.5 rounded-lg shadow-md border border-gray-100 w-64`}>
          <div className="flex justify-between items-center mb-3">
            <button type="button" onClick={prevMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-800 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M15 19l-7-7 7-7"/></svg>
            </button>
            <div className="font-black text-gray-900 text-xs uppercase tracking-widest">
              {viewDate.toLocaleString('default', { month: 'long', year: 'numeric' })}
            </div>
            <button type="button" onClick={nextMonth} className="p-1 hover:bg-gray-100 rounded-full text-gray-800 transition-colors">
              <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 5l7 7-7 7"/></svg>
            </button>
          </div>
          <div className="grid grid-cols-7 gap-1 mb-2">
            {['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'].map(d => (
              <div key={d} className="text-center text-[9px] font-black text-gray-400 uppercase">{d}</div>
            ))}
          </div>
          <div className="grid grid-cols-7 gap-1">
            {days.map((day, idx) => {
              if (!day) return <div key={`empty-${idx}`} />;
              const isSelected = value && new Date(value).getDate() === day && new Date(value).getMonth() === viewDate.getMonth() && new Date(value).getFullYear() === viewDate.getFullYear();
              const isToday = new Date().getDate() === day && new Date().getMonth() === new Date().getMonth() && new Date().getFullYear() === new Date().getFullYear();
              
              return (
                <button
                  key={day}
                  type="button"
                  onClick={(e) => { e.preventDefault(); handleSelect(day); }}
                  className={`w-7 h-7 rounded-full flex items-center justify-center text-xs font-bold transition-all mx-auto ${
                    isSelected 
                      ? `${theme.activeBg} text-white shadow-lg scale-105` 
                      : isToday 
                        ? `bg-gray-100 ${theme.activeText}` 
                        : `text-gray-600 hover:bg-gray-50 ${theme.hoverText}`
                  }`}
                >
                  {day}
                </button>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
};
