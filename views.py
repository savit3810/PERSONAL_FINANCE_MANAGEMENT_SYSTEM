from django.shortcuts import render, redirect
from django.http import JsonResponse
from .models import Bill, ContactMessage

# Home Page
def home(request):
    return render(request, 'index.html')

# Bill Payments - Handle Bills
def bill_payments(request):
    if request.method == 'POST':
        bill_name = request.POST.get('billName')
        bill_amount = request.POST.get('billAmount')
        bill_due_date = request.POST.get('billDueDate')
        
        Bill.objects.create(name=bill_name, amount=bill_amount, due_date=bill_due_date, status='Pending')
        return JsonResponse({'message': 'Bill Added Successfully'})
    
    bills = Bill.objects.all()
    return render(request, 'bills.html', {'bills': bills})

# Mark Bill as Paid
def mark_bill_paid(request, bill_id):
    bill = Bill.objects.get(id=bill_id)
    bill.status = 'Paid'
    bill.save()
    return JsonResponse({'message': 'Bill marked as Paid'})

# Delete Bill
def delete_bill(request, bill_id):
    bill = Bill.objects.get(id=bill_id)
    bill.delete()
    return JsonResponse({'message': 'Bill Deleted'})

# Graphs & Reports
def graphs(request):
    return render(request, 'graphs.html')

# Contact Form
def contact(request):
    if request.method == 'POST':
        name = request.POST.get('name')
        email = request.POST.get('email')
        message = request.POST.get('message')
        
        ContactMessage.objects.create(name=name, email=email, message=message)
        return JsonResponse({'message': 'Message Sent Successfully'})
    
    return render(request, 'contact.html')
