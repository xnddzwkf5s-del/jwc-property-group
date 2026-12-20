/* moved out of a page by tools/harden.py, so the pages run no script from inside themselves */
var q=new URLSearchParams(location.search);var t=q.get('sold')==='1'?'sold.html':q.get('show_in_rental')==='true'?'lease.html':'buy.html';if(t!=='buy.html')location.replace('/'+t+location.hash);
