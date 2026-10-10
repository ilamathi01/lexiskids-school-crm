package com.schoolcrm.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "CRM_PARENTS")
public class Parent {

    @Id
    @GeneratedValue(
        strategy = GenerationType.SEQUENCE,
        generator = "parent_seq_generator"
    )
    @SequenceGenerator(
        name = "parent_seq_generator",
        sequenceName = "CRM_PARENT_SEQ",
        allocationSize = 1
    )
    @Column(name = "ID")
    private Long id;

    @Column(name = "NAME", nullable = false)
    private String name;

    @Column(name = "PHONE")
    private String phone;

    @Column(name = "WHATSAPP_NUMBER")
    private String whatsappNumber;

    @Column(name = "EMAIL")
    private String email;

    @Column(name = "ADDRESS")
    private String address;

    public Parent() {
    }

    public Long getId() {
        return id;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public String getPhone() {
        return phone;
    }

    public void setPhone(String phone) {
        this.phone = phone;
    }

    public String getWhatsappNumber() {
        return whatsappNumber;
    }

    public void setWhatsappNumber(String whatsappNumber) {
        this.whatsappNumber = whatsappNumber;
    }

    public String getEmail() {
        return email;
    }

    public void setEmail(String email) {
        this.email = email;
    }

    public String getAddress() {
        return address;
    }

    public void setAddress(String address) {
        this.address = address;
    }
}